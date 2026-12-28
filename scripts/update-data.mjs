#!/usr/bin/env node
/**
 * Refreshes src/data/live.json, the snapshot this site is built from:
 *   - contribution calendar (GitHub)
 *   - commits and changed lines in every FinnOS repository (git history)
 *   - public repositories
 *   - latest Vox Icari articles
 *
 * Run it with:  node scripts/update-data.mjs
 * No token needed. GITHUB_TOKEN is used when it is set.
 * .github/workflows/update.yml runs this every six hours.
 *
 * Between two runs the browser tops the numbers up by itself, see src/lib/live.tsx.
 */
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const USER = "oskar26";
const ORG = "Finn-Technologies";
const BLOG = "https://vox-icari.de";

/** Every address Oskar commits with. The first one is linked to the GitHub account. */
const AUTHORS = ["148368050+oskar26@", "oskar@oskar.linux", "oskar26@users.noreply", "oskar@hain.local"];
const LINKED = "148368050";

/** Order decides which repository keeps a commit that exists in two of them. New ones are appended. */
const KNOWN = ["FinnOS", "Share", "Flourish", "Console", "Viewer", "Settings", "Finn-System-UI", "DeepSystem"];

/** Only code counts as lines, no lockfiles, data, patches or vendored code. */
const CODE = /(\.(rs|qml|cpp|cc|hpp|h|c|py|sh|js|mjs|ts|tsx|css|html|cmake|toml|yml|yaml|cfg|conf|service|qrc|desktop|registry|ps1)$)|(CMakeLists\.txt$)|(Makefile$)/;
const SKIP = /(^|\/)(vendor|third_party|node_modules|dist|build)\/|\.lock$|\.min\.|harness\/benchmark|\.patch$/;
/** This commit copied code that is already counted in its own repository. */
const COPIES = ["apps: bring newest standalone"];

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const file = path.join(root, "src/data/live.json");
const cache = process.env.REPO_CACHE || path.join(os.tmpdir(), "portfolio-repos");
const run = promisify(execFile);
const git = async (args) => (await run("git", args, { maxBuffer: 1e9 })).stdout;
const old = existsSync(file) ? JSON.parse(await readFile(file, "utf8")) : null;

async function get(url, type = "json") {
  const headers = { "User-Agent": "portfolio-update", Accept: type === "json" ? "application/json" : "text/html" };
  if (process.env.GITHUB_TOKEN && url.startsWith("https://api.github.com")) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return { body: type === "json" ? await res.json() : await res.text(), headers: res.headers };
}

/** Runs one part and keeps the previous value if its source is down. */
async function keep(name, fallback, part) {
  try {
    return await part();
  } catch (error) {
    if (fallback === undefined || fallback === null) throw error;
    console.warn(`! ${name}: ${error.message}. Keeping the previous data.`);
    return fallback;
  }
}

const text = (html) =>
  html
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp);/g, (_, n) => ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " })[n])
    .replace(/\s+/g, " ")
    .trim();

/* ---------- git history ---------- */

async function clone(owner, name, blobs) {
  const dir = path.join(cache, `${owner}-${name}${blobs ? "" : "-light"}.git`);
  if (existsSync(dir)) await git(["-C", dir, "fetch", "--quiet", "--prune", "origin", "+refs/heads/*:refs/heads/*"]);
  else await git(["clone", "--bare", "--quiet", ...(blobs ? [] : ["--filter=blob:none"]), `https://github.com/${owner}/${name}.git`, dir]);
  return dir;
}

const mine = AUTHORS.map((a) => `--author=${a}`);
const count = async (dir, ref) => (await git(["-C", dir, "log", ref, ...mine, "--format=%h"])).split("\n").filter(Boolean).length;

async function orgRepos() {
  try {
    const { body } = await get(`https://api.github.com/orgs/${ORG}/repos?per_page=100`);
    return body.filter((r) => !r.fork && !r.archived).map((r) => r.name);
  } catch {
    const { body } = await get(`https://github.com/orgs/${ORG}/repositories`, "html");
    return [...new Set([...body.matchAll(new RegExp(`href="/${ORG}/([\\w.-]+)/stargazers"`, "gi"))].map((m) => m[1]))];
  }
}

async function finnos() {
  const names = [...new Set([...KNOWN, ...(await orgRepos().catch(() => []))])];
  const found = [];
  await Promise.all(
    names.map(async (name) => {
      const light = await clone(ORG, name, false).catch(() => null);
      if (light && (await count(light, "--all"))) found.push(name);
    }),
  );
  found.sort((a, b) => (KNOWN.indexOf(a) + 1 || 99) - (KNOWN.indexOf(b) + 1 || 99) || a.localeCompare(b));

  const seen = new Set();
  const days = {};
  const unlinked = {};
  const repos = [];
  let last = null;

  for (const [index, id] of found.entries()) {
    const dir = await clone(ORG, id, true);
    const log = await git(["-C", dir, "log", "--all", ...mine, "--numstat", "--date=short", "--format=C|%H|%at|%ad|%ae|%s"]);
    const repo = { id, commits: 0, added: 0, removed: 0 };
    let day = null;
    let lines = false;

    for (const line of log.split("\n")) {
      if (line.startsWith("C|")) {
        const [, , at, date, email, ...subject] = line.split("|");
        const title = subject.join("|");
        const key = `${at}|${title}`;
        day = null;
        if (seen.has(key)) continue;
        seen.add(key);
        repo.commits++;
        day = days[date] ??= { per: [], added: 0, removed: 0 };
        day.per[index] = (day.per[index] || 0) + 1;
        lines = !COPIES.some((c) => title.startsWith(c));
        if (!email.includes(LINKED)) unlinked[date] = (unlinked[date] || 0) + 1;
        if (!last || +at > last.at) last = { at: +at, repo: id };
        continue;
      }
      const [plus, minus, name] = line.split("\t");
      if (!day || !lines || !name || plus === "-") continue;
      const target = name.replace(/\}$/, "");
      if (!CODE.test(target) || SKIP.test(target)) continue;
      repo.added += +plus;
      repo.removed += +minus;
      day.added += +plus;
      day.removed += +minus;
    }
    repos.push(repo);
    console.log(`  ${id}: ${repo.commits} commits, +${repo.added} -${repo.removed}`);
  }
  return { repos, days, unlinked, last: last && { repo: last.repo, date: new Date(last.at * 1000).toISOString() } };
}

/* ---------- contribution calendar ---------- */

async function calendar(finn) {
  const { body } = await get(`https://github.com/users/${USER}/contributions`, "html");
  const dates = Object.fromEntries([...body.matchAll(/data-date="([\d-]+)" id="([^"]+)"/g)].map((m) => [m[2], m[1]]));
  const github = {};
  for (const m of body.matchAll(/for="(contribution-day-component[^"]+)"[^>]*>(No|[\d,]+) contribution/g))
    github[dates[m[1]]] = m[2] === "No" ? 0 : +m[2].replace(/,/g, "");
  if (Object.keys(github).length < 300) throw new Error("the calendar page changed");

  return [...new Set([...Object.keys(github), ...Object.keys(finn.days)])].sort().flatMap((date) => {
    const day = finn.days[date];
    const per = day ? finn.repos.map((_, i) => day.per[i] || 0) : null;
    const own = per ? per.reduce((a, b) => a + b, 0) : 0;
    const total = Math.max((github[date] || 0) + (finn.unlinked[date] || 0), own);
    if (!total) return [];
    return [own ? [date, total, own, per, day.added, day.removed] : [date, total]];
  });
}

/* ---------- repositories and articles ---------- */

async function repositories() {
  try {
    const { body } = await get(`https://api.github.com/users/${USER}/repos?per_page=100&sort=pushed`);
    return body.map((r) => ({ name: r.name, description: r.description, language: r.language, pushed: r.pushed_at, fork: r.fork }));
  } catch {
    const { body } = await get(`https://github.com/${USER}?tab=repositories`, "html");
    const list = body.split('itemprop="owns"').slice(1).map((li) => ({
      name: li.match(/itemprop="name codeRepository"[^>]*>\s*([\w.-]+)/)?.[1],
      description: text(li.match(/itemprop="description"[^>]*>([\s\S]*?)<\/p>/)?.[1] || "") || null,
      language: li.match(/itemprop="programmingLanguage"[^>]*>([^<]+)</)?.[1] || null,
      pushed: li.match(/<relative-time[^>]*datetime="([^"]+)"/)?.[1] || null,
      fork: li.includes("Forked from"),
    }));
    if (!list.some((r) => r.name)) throw new Error("the repository page changed");
    return list.filter((r) => r.name);
  }
}

async function articles() {
  const { body, headers } = await get(`${BLOG}/wp-json/wp/v2/posts?per_page=6&_embed=wp:featuredmedia,wp:term`);
  return {
    count: +headers.get("x-wp-total") || body.length,
    items: body.map((post) => {
      const media = post._embedded?.["wp:featuredmedia"]?.[0];
      const size = media?.media_details?.sizes?.medium_large || media?.media_details?.sizes?.large || media?.media_details?.sizes?.full;
      const terms = (post._embedded?.["wp:term"] || []).flat().filter((t) => t.taxonomy === "category");
      return {
        title: text(post.title.rendered),
        url: post.link,
        date: post.date.slice(0, 10),
        section: text(terms[0]?.name || ""),
        image: size ? { src: size.source_url, w: size.width, h: size.height } : null,
      };
    }),
  };
}

/* ---------- write the snapshot ---------- */

await mkdir(cache, { recursive: true });
console.log("FinnOS repositories");
const generatedAt = new Date().toISOString();
const finn = await keep("FinnOS", old && { ...old.finn, stale: true }, finnos);
const days = finn.stale ? old.days : await keep("Calendar", old?.days, () => calendar(finn));
const data = {
  generatedAt: finn.stale ? old.generatedAt : generatedAt,
  finn: { repos: finn.repos, last: finn.last },
  days,
  projects: await keep("Projects", old?.projects, async () => ({
    hain: await count(await clone(USER, "hain", false), "HEAD"),
    procam: await count(await clone(USER, "procam", false), "HEAD"),
  })),
  repos: await keep("Repositories", old?.repos, repositories),
  articles: await keep("Vox Icari", old?.articles, articles),
};
await writeFile(file, `${JSON.stringify(data, null, 1).replace(/\[\s+("20[\d-]+"[^\]]*(?:\[[^\]]*\])?[^\]]*)\]/g, (row) => row.replace(/\s+/g, " "))}\n`);

const sum = (f) => data.finn.repos.reduce((a, r) => a + f(r), 0);
console.log(`${data.days.reduce((a, d) => a + d[1], 0)} contributions, ${sum((r) => r.commits)} FinnOS commits, +${sum((r) => r.added)} -${sum((r) => r.removed)} lines`);
console.log(`${data.repos.length} repositories, ${data.articles.items.length} of ${data.articles.count} articles`);
console.log(`Wrote ${path.relative(root, file)}`);
