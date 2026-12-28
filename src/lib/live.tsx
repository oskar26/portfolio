import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import snapshot from "../data/live.json";

/**
 * Two layers keep the site current:
 * 1. src/data/live.json, rebuilt by scripts/update-data.mjs (GitHub Action, every six hours)
 * 2. this file: on every visit the browser asks GitHub and vox-icari.de for anything newer
 *    and adds it on top. Results are kept for ten minutes. If a request fails, the snapshot stays.
 */

export type Day = { date: string; total: number; finn: number; per: number[]; added: number; removed: number };
export type FinnRepo = { id: string; commits: number; added: number; removed: number };
export type Repo = { name: string; description: string | null; language: string | null; pushed: string | null; fork: boolean };
export type Article = { title: string; url: string; date: string; section: string; image: { src: string; w: number; h: number } | null };

type FreshCommit = { sha: string; repo: string; owner: string; date: string; day: string; added: number; removed: number };
type Fresh = { at: number; commits: FreshCommit[]; articles: Article[] | null; articleCount: number | null; repos: Repo[] | null };

export type Live = {
  /** 53 weeks, starting on a Sunday, one entry per day */
  days: Day[];
  finnRepos: FinnRepo[];
  contributions: number;
  commits: number;
  added: number;
  removed: number;
  /** First day with a FinnOS commit */
  finnSince: string;
  /** "in 2026", or "in the last year" once the window spans two years with work in both */
  period: string;
  last: { repo: string; date: string } | null;
  repos: Repo[];
  articles: Article[];
  articleCount: number;
  projects: Record<string, number>;
  /** True once the browser has checked for newer data */
  checked: boolean;
  /** When the built-in snapshot was made */
  generatedAt: string;
};

const USER = "oskar26";
const ORG = "Finn-Technologies";
const KEY = "oskar-live-2";
const TTL = 10 * 60 * 1000;
const CODE = /(\.(rs|qml|cpp|cc|hpp|h|c|py|sh|js|mjs|ts|tsx|css|html|cmake|toml|yml|yaml|cfg|conf|service|qrc|desktop|registry|ps1)$)|(CMakeLists\.txt$)|(Makefile$)/;

const berlin = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit" });
const iso = (d: Date) => d.toISOString().slice(0, 10);
const DAY = 86_400_000;

type Row = [string, number, number?, number[]?, number?, number?];

function merge(fresh: Fresh | null): Live {
  const byDate = new Map<string, Day>();
  for (const [date, total, finn = 0, per = [], added = 0, removed = 0] of snapshot.days as unknown as Row[])
    byDate.set(date, { date, total, finn, per: [...per], added, removed });
  const finnRepos: FinnRepo[] = snapshot.finn.repos.map((r) => ({ ...r }));
  let last = snapshot.finn.last as Live["last"];

  for (const c of fresh?.commits ?? []) {
    const day = byDate.get(c.day) ?? { date: c.day, total: 0, finn: 0, per: [], added: 0, removed: 0 };
    byDate.set(c.day, day);
    day.total++;
    if (c.owner !== ORG) continue;
    let index = finnRepos.findIndex((r) => r.id === c.repo);
    if (index < 0) index = finnRepos.push({ id: c.repo, commits: 0, added: 0, removed: 0 }) - 1;
    const repo = finnRepos[index];
    repo.commits++;
    repo.added += c.added;
    repo.removed += c.removed;
    day.finn++;
    day.per[index] = (day.per[index] || 0) + 1;
    day.added += c.added;
    day.removed += c.removed;
    if (!last || c.date > last.date) last = { repo: c.repo, date: c.date };
  }

  // The window always ends today and starts on the Sunday 52 weeks earlier, like on GitHub
  const newest = [...byDate.keys()].sort().pop() ?? iso(new Date());
  const today = berlin.format(new Date());
  const end = new Date(`${newest > today ? newest : today}T00:00:00Z`);
  const start = new Date(end.getTime() - (52 * 7 + end.getUTCDay()) * DAY);
  const days: Day[] = [];
  for (let t = start.getTime(); t <= end.getTime(); t += DAY) {
    const date = iso(new Date(t));
    days.push(byDate.get(date) ?? { date, total: 0, finn: 0, per: [], added: 0, removed: 0 });
  }

  const active = days.filter((d) => d.total);
  const years = new Set(active.map((d) => d.date.slice(0, 4)));
  const sum = (f: (r: FinnRepo) => number) => finnRepos.reduce((a, r) => a + f(r), 0);

  return {
    days,
    finnRepos,
    contributions: days.reduce((a, d) => a + d.total, 0),
    commits: sum((r) => r.commits),
    added: sum((r) => r.added),
    removed: sum((r) => r.removed),
    finnSince: [...byDate.values()].filter((d) => d.finn).map((d) => d.date).sort()[0] ?? "2026-12-09",
    period: years.size === 1 ? `in ${[...years][0]}` : "in the last year",
    last,
    repos: fresh?.repos ?? (snapshot.repos as Repo[]),
    articles: fresh?.articles ?? (snapshot.articles.items as Article[]),
    articleCount: fresh?.articleCount ?? snapshot.articles.count,
    projects: snapshot.projects,
    checked: Boolean(fresh),
    generatedAt: snapshot.generatedAt,
  };
}

/* ---------- fresh data ---------- */

async function json<T>(url: string): Promise<{ body: T; headers: Headers }> {
  const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(String(res.status));
  return { body: (await res.json()) as T, headers: res.headers };
}

const store = {
  read<T>(key: string): T | null {
    try {
      return JSON.parse(localStorage.getItem(key) ?? "null") as T | null;
    } catch {
      return null;
    }
  },
  write(key: string, value: unknown) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* private mode: just fetch again next time */
    }
  },
};

type SearchItem = { sha: string; url: string; commit: { author: { date: string } }; repository: { name: string; owner: { login: string } } };
type CommitDetail = { files?: { filename: string; additions: number; deletions: number }[] };

async function freshCommits(): Promise<FreshCommit[]> {
  const since = encodeURIComponent(snapshot.generatedAt.replace(/\.\d+Z$/, "Z"));
  const { body } = await json<{ items: SearchItem[] }>(
    `https://api.github.com/search/commits?q=author:${USER}+author-date:%3E${since}&sort=author-date&order=desc&per_page=100`,
  );
  const lines = store.read<Record<string, [number, number]>>(`${KEY}-lines`) ?? {};
  let budget = 12; // GitHub allows 60 requests an hour without a login

  const commits = await Promise.all(
    body.items.map(async (item): Promise<FreshCommit> => {
      const owner = item.repository.owner.login;
      if (owner === ORG && !lines[item.sha] && budget-- > 0) {
        try {
          const detail = await json<CommitDetail>(item.url);
          const files = (detail.body.files ?? []).filter((f) => CODE.test(f.filename));
          lines[item.sha] = [files.reduce((a, f) => a + f.additions, 0), files.reduce((a, f) => a + f.deletions, 0)];
        } catch {
          /* the next visit tries again */
        }
      }
      const [added, removed] = lines[item.sha] ?? [0, 0];
      const date = new Date(item.commit.author.date);
      return { sha: item.sha, repo: item.repository.name, owner, date: date.toISOString(), day: berlin.format(date), added, removed };
    }),
  );
  store.write(`${KEY}-lines`, lines);
  return commits;
}

const plain = (html: string) => (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").replace(/\s+/g, " ").trim();

type WpSize = { source_url: string; width: number; height: number };
type WpPost = {
  link: string;
  date: string;
  title: { rendered: string };
  _embedded?: { "wp:featuredmedia"?: { media_details?: { sizes?: Record<string, WpSize> } }[]; "wp:term"?: { taxonomy: string; name: string }[][] };
};

async function freshArticles() {
  const { body, headers } = await json<WpPost[]>("https://vox-icari.de/wp-json/wp/v2/posts?per_page=6&_embed=wp:featuredmedia,wp:term");
  const items = body.map((post): Article => {
    const sizes = post._embedded?.["wp:featuredmedia"]?.[0]?.media_details?.sizes;
    const size = sizes?.medium_large ?? sizes?.large ?? sizes?.full;
    const section = (post._embedded?.["wp:term"] ?? []).flat().find((t) => t.taxonomy === "category")?.name ?? "";
    return {
      title: plain(post.title.rendered),
      url: post.link,
      date: post.date.slice(0, 10),
      section: plain(section),
      image: size ? { src: size.source_url, w: size.width, h: size.height } : null,
    };
  });
  return { items, count: Number(headers.get("x-wp-total")) || null };
}

async function freshRepos(): Promise<Repo[]> {
  type Raw = { name: string; description: string | null; language: string | null; pushed_at: string; fork: boolean };
  const { body } = await json<Raw[]>(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`);
  return body.map((r) => ({ name: r.name, description: r.description, language: r.language, pushed: r.pushed_at, fork: r.fork }));
}

async function load(): Promise<Fresh> {
  const cached = store.read<Fresh & { snapshot: string }>(KEY);
  if (cached && cached.snapshot === snapshot.generatedAt && Date.now() - cached.at < TTL) return cached;
  const [commits, posts, repos] = await Promise.allSettled([freshCommits(), freshArticles(), freshRepos()]);
  const usable = cached?.snapshot === snapshot.generatedAt ? cached : null;
  const fresh: Fresh = {
    at: Date.now(),
    commits: commits.status === "fulfilled" ? commits.value : (usable?.commits ?? []),
    articles: posts.status === "fulfilled" && posts.value.items.length ? posts.value.items : (usable?.articles ?? null),
    articleCount: posts.status === "fulfilled" ? posts.value.count : (usable?.articleCount ?? null),
    repos: repos.status === "fulfilled" ? repos.value : (usable?.repos ?? null),
  };
  store.write(KEY, { ...fresh, snapshot: snapshot.generatedAt });
  return fresh;
}

/* ---------- React ---------- */

const Context = createContext<Live | null>(null);

export function LiveProvider({ children }: { children: ReactNode }) {
  const [fresh, setFresh] = useState<Fresh | null>(null);

  useEffect(() => {
    let alive = true;
    const refresh = () => {
      if (!document.hidden) load().then((f) => alive && setFresh((old) => (old?.at === f.at ? old : f)));
    };
    refresh();
    const timer = window.setInterval(refresh, TTL);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const live = useMemo(() => merge(fresh), [fresh]);
  return <Context.Provider value={live}>{children}</Context.Provider>;
}

export function useLive(): Live {
  const live = useContext(Context);
  if (!live) throw new Error("useLive needs a LiveProvider");
  return live;
}

/** What visitors know the FinnOS repositories as. */
export const finnNames: Record<string, [name: string, what: string]> = {
  FinnOS: ["FinnOS", "the operating system itself"],
  Share: ["Handshake", "file sharing"],
  Flourish: ["Flourish", "experimental browser"],
  Console: ["Terminal", "terminal emulator"],
  Viewer: ["Viewer", "documents, PDF and video"],
  Settings: ["Settings", "settings app"],
  "Finn-System-UI": ["System UI", "desktop shell"],
  DeepSystem: ["DeepSystem", "local AI chat"],
};
export const finnName = (id: string) => finnNames[id]?.[0] ?? id;
