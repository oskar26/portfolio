import { useMemo, useState, type PointerEvent } from "react";
import { formatDay } from "../lib/format";
import { useLive } from "../lib/live";
import { BLUES, GREYS, dayColor } from "../lib/palette";
import { cn } from "../utils/cn";
import { Lines } from "./FinnActivity";

const WEEKS = 53;

export function ContributionGrid() {
  const { days, contributions, commits, period } = useLive();
  const [finnOnly, setFinnOnly] = useState(false);
  const [active, setActive] = useState<number | null>(null);
  const best = useMemo(() => days.reduce((a, b) => (b.total > a.total ? b : a)), [days]);
  const sum = finnOnly ? commits : contributions;

  /** Columns where a month begins, for the labels above the grid. */
  const months = useMemo(() => {
    let last = -9;
    return days.flatMap((d, i) => {
      const col = Math.floor(i / 7);
      if (!d.date.endsWith("-01") || col - last < 3 || col > WEEKS - 3) return [];
      last = col;
      return [{ col, name: new Date(`${d.date}T00:00:00Z`).toLocaleString("en", { month: "short", timeZone: "UTC" }) }];
    });
  }, [days]);

  const pick = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const col = Math.min(WEEKS - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * WEEKS)));
    const row = Math.min(6, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * 7)));
    const index = col * 7 + row;
    setActive(index < days.length ? index : null);
  };

  const day = active !== null ? days[active] : null;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="min-h-[3.1em] flex-1 text-ink-2 tabular-nums sm:min-h-0" aria-live="polite">
          {day ? (
            <>
              <strong className="subtitle block text-ink sm:mr-2 sm:inline">{formatDay(day.date)}</strong>
              <span className="text-ink">
                {day.total} {day.total === 1 ? "contribution" : "contributions"}
                {day.finn > 0 && `, ${day.finn} in FinnOS`}
              </span>{" "}
              {day.added + day.removed > 0 && <Lines added={day.added} removed={day.removed} className="font-semibold" />}
            </>
          ) : (
            <>
              <strong className="subtitle block text-ink sm:mr-1 sm:inline">{sum}</strong> {finnOnly ? "commits in FinnOS repositories" : "contributions"} {period}.
              Busiest day: {formatDay(best.date)} with {best.total}.
            </>
          )}
        </p>
        <div
          className="relative grid shrink-0 grid-cols-2 gap-1 rounded-full bg-surface p-1"
          role="group"
          aria-label="Filter the commit calendar"
        >
          <span
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-blue shadow-[0_6px_16px_-8px_rgb(68_98_255/0.8)] transition-transform duration-[250ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ transform: finnOnly ? "translateX(100%)" : "none" }}
          />
          {[false, true].map((v) => (
            <button
              key={String(v)}
              type="button"
              aria-pressed={finnOnly === v}
              onClick={() => setFinnOnly(v)}
              className={cn(
                "press relative z-10 min-h-9 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition-colors duration-200",
                finnOnly === v ? "text-white" : "text-ink-2 hover:text-ink",
              )}
            >
              {v ? "FinnOS only" : "Everything"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <div className="grid h-5 grid-cols-[repeat(53,minmax(0,1fr))] text-[0.8125rem] leading-5 text-ink-2" aria-hidden="true">
          {months.map((m) => (
            <span key={m.col} className="w-0 whitespace-nowrap" style={{ gridColumnStart: m.col + 1, gridRowStart: 1 }}>
              {m.name}
            </span>
          ))}
        </div>
        <div
          className="mt-1.5 grid touch-pan-y grid-flow-col grid-cols-[repeat(53,minmax(0,1fr))] grid-rows-7 gap-px select-none sm:gap-[3px]"
          role="img"
          aria-label={`Commit calendar, 53 weeks by 7 days. ${sum} ${finnOnly ? "FinnOS commits" : "contributions"} ${period}.`}
          onPointerDown={pick}
          onPointerMove={pick}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
        >
          {days.map((d, i) => (
            <span
              key={d.date}
              className={cn("aspect-square rounded-[1.5px] sm:rounded-[3px]", active === i && "outline-2 outline-offset-1 outline-ink")}
              style={{ backgroundColor: dayColor(d.total, d.finn, finnOnly) }}
            />
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-2">
        <Legend colors={BLUES} label="Days with FinnOS commits" />
        {!finnOnly && <Legend colors={GREYS} label="Other work" />}
      </div>
    </div>
  );
}

function Legend({ colors, label }: { colors: string[]; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className="flex gap-[3px]" aria-hidden="true">
        {colors.map((c) => (
          <span key={c} className="size-3 rounded-[3px]" style={{ backgroundColor: c }} />
        ))}
      </span>
      {label}
    </span>
  );
}
