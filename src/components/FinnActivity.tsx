import { useMemo, useState, type PointerEvent } from "react";
import { ago, num } from "../lib/format";
import { finnName, finnNames, useLive } from "../lib/live";
import { useTween } from "../lib/motion";
import { cn } from "../utils/cn";

/** Added and removed lines, green and red. */
export function Lines({ added, removed, className }: { added: number; removed: number; className?: string }) {
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)}>
      <span className="text-plus">+{num(added)}</span> <span className="text-minus">−{num(removed)}</span>
    </span>
  );
}

const SHADES = ["#4462FF", "#7C92FF", "#A3B2FF", "#C3CCFF", "#DDE3FF", "#F0F2FF"];
const GREENS = ["#4ADE80", "#5FE391", "#74E8A1", "#89ECB1", "#9EF0C0", "#B3F4CF"];
const REDS = ["#FF7D7D", "#FF8E8E", "#FF9E9E", "#FFAEAE", "#FFBEBE", "#FFCECE"];

/** All my FinnOS work in two bars: commits above, changed lines below. Slide over them to look at one repository. */
export function FinnActivity() {
  const live = useLive();
  const [picked, setPicked] = useState<number | null>(null);

  const parts = useMemo(() => {
    const sorted = live.finnRepos.filter((r) => r.commits).sort((a, b) => b.commits - a.commits);
    const small = sorted.slice(5);
    const all = sorted.slice(0, 5).map((r) => ({ ...r, name: finnName(r.id), what: finnNames[r.id]?.[1] ?? "" }));
    const sum = (key: "commits" | "added" | "removed") => small.reduce((a, r) => a + r[key], 0);
    if (small.length)
      all.push({ id: "rest", name: small.map((r) => finnName(r.id)).join(", "), what: "", commits: sum("commits"), added: sum("added"), removed: sum("removed") });
    return all;
  }, [live.finnRepos]);

  const now = picked === null ? live : parts[picked];
  const commits = useTween(now.commits);
  const added = useTween(now.added);
  const removed = useTween(now.removed);

  const under = (e: PointerEvent) => {
    const part = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-part]");
    return part ? Number(part.dataset.part) : null;
  };
  const slide = (e: PointerEvent) => {
    const part = under(e);
    if (part !== null) setPicked(part);
  };
  /** Tapping the same part again goes back to the total. */
  const press = (e: PointerEvent) => {
    const part = under(e);
    setPicked((old) => (e.pointerType !== "mouse" && old === part ? null : part));
  };

  const changed = (key: "added" | "removed", shades: string[]) => (
    <div className="flex min-w-3 gap-px" style={{ flex: `${live[key]} 1 0%` }}>
      {parts.map((p, i) => (
        <span key={p.id} data-part={i} data-on={picked === i || undefined} className="bar-part" style={{ flex: `${p[key]} 1 0%`, backgroundColor: shades[i] }} />
      ))}
    </div>
  );

  return (
    <div>
      <p className="flex flex-col gap-x-8 gap-y-0.5 tabular-nums sm:flex-row sm:items-baseline sm:justify-between">
        <span className="title">
          {num(commits)} <span className="text-night-2text">{commits === 1 ? "commit" : "commits"}</span>
        </span>
        <span className="title">
          <Lines added={added} removed={removed} /> <span className="text-night-2text">lines</span>
        </span>
      </p>

      <div
        className="bars mt-3 touch-pan-y select-none"
        data-picked={picked !== null || undefined}
        onPointerDown={press}
        onPointerMove={slide}
        onPointerLeave={(e) => e.pointerType === "mouse" && setPicked(null)}
      >
        <div className="flex h-11 gap-px overflow-hidden rounded-t-xl" role="group" aria-label="Commits by repository">
          {parts.map((p, i) => (
            <button
              key={p.id}
              type="button"
              data-part={i}
              data-on={picked === i || undefined}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setPicked(i)}
              onBlur={() => setPicked(null)}
              className={cn("bar-part min-w-3 text-left text-[0.8125rem] leading-[2.75rem] font-semibold sm:text-sm", i === 0 ? "text-white" : "text-night")}
              style={{ flex: `${p.commits} 1 0%`, backgroundColor: SHADES[i] }}
              aria-label={`${p.name}: ${p.commits} commits, ${num(p.added)} lines added, ${num(p.removed)} removed`}
            >
              {/* The name wraps out of sight when its part is too narrow */}
              <span className="h-11 w-[3px] sm:w-3" aria-hidden="true" />
              <span className="tracking-[-0.03em] whitespace-nowrap sm:tracking-normal" aria-hidden="true">
                {p.id === "rest" ? "Other" : p.name}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-px flex h-6 gap-[3px] overflow-hidden rounded-b-xl" aria-hidden="true">
          {changed("added", GREENS)}
          {changed("removed", REDS)}
        </div>
      </div>

      <p className="mt-3 flex min-h-[1.5em] flex-wrap items-center gap-x-3 gap-y-1 text-[0.95rem] text-night-2text" aria-live="polite">
        {picked !== null ? (
          <>
            <strong className="font-semibold text-night-text">{parts[picked].name}</strong>
            {parts[picked].what && `, ${parts[picked].what}`}
          </>
        ) : (
          <>
            <span>{live.last && `Last commit ${ago(live.last.date)}, in ${finnName(live.last.repo)}.`}</span>
            <span className="text-sm text-night-2text">
              {live.checked ? "Checked just now" : `Snapshot ${ago(live.generatedAt)}`}
            </span>
          </>
        )}
      </p>
    </div>
  );
}
