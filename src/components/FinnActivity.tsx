import { ago, formatSince, num } from "../lib/format";
import { finnName, useLive } from "../lib/live";
import { cn } from "../utils/cn";

/** Added and removed lines, green and red. */
export function Lines({ added, removed, className }: { added: number; removed: number; className?: string }) {
  return (
    <span className={cn("whitespace-nowrap tabular-nums", className)}>
      <span className="text-plus">+{num(added)}</span> <span className="text-minus">−{num(removed)}</span>
    </span>
  );
}

/** All my FinnOS work in two numbers. */
export function FinnActivity() {
  const live = useLive();

  return (
    <div className="border-y border-rule py-5">
      <p className="flex flex-col gap-x-8 gap-y-0.5 tabular-nums sm:flex-row sm:items-baseline sm:justify-between">
        <span className="title">
          {num(live.commits)} <span className="text-ink-2">commits</span>
        </span>
        <span className="title">
          <Lines added={live.added} removed={live.removed} /> <span className="text-ink-2">lines</span>
        </span>
      </p>
      <p className="mt-2 flex flex-wrap gap-x-3 text-[0.95rem] text-ink-2">
        <span>Since {formatSince(live.finnSince)}.</span>
        {live.last && <span>{`Last commit ${ago(live.last.date)}, in ${finnName(live.last.repo)}.`}</span>}
        {!live.checked && <span>Snapshot {ago(live.generatedAt)}.</span>}
      </p>
    </div>
  );
}
