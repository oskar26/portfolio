import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { formatDay } from "../../lib/format";
import { finnName, useLive } from "../../lib/live";
import { reducedMotion } from "../../lib/motion";
import { cn } from "../../utils/cn";
import { MODES, type Picked } from "./modes";
import type { createScene } from "./scene";

const LABELS = ["Name", "Year", "FinnOS", "Camera", "Paper"];
const LAST = MODES.length - 1;

export function CubeField() {
  const live = useLive();
  const data = useRef(live);
  data.current = live;
  const stage = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const roller = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof createScene> | null>(null);
  const roll = useRef({ u: 0, lo: 0, hi: 1, f: 0, raf: 0 });
  const drag = useRef<{ id: number; x: number; u: number; moved: boolean; lx: number; lt: number; v: number } | null>(null);
  const auto = useRef(!reducedMotion());
  const visible = useRef(true);
  const [active, setActive] = useState(0);
  const [day, setDay] = useState<number | null>(null);
  const [pick, setPick] = useState<Picked | null>(null);
  const [failed, setFailed] = useState(false);

  /** Puts the little cube at position u and tells the scene how far the change has come. */
  const show = useCallback((u: number, lo: number, hi: number, f: number) => {
    Object.assign(roll.current, { u, lo, hi, f });
    const width = track.current?.clientWidth ?? 0;
    const el = roller.current;
    if (el && width) {
      // It rolls over its edges without slipping: one quarter turn per side length
      const gap = width / MODES.length;
      const turns = Math.max(1, Math.round(gap / 28));
      const side = gap / turns;
      const at = u * turns;
      const whole = Math.floor(at + 1e-6);
      const x = Math.min(0.5, Math.max(-0.5, at - whole - 0.5));
      const angle = whole * 90 + 45 + (Math.asin(x * Math.SQRT2) * 180) / Math.PI;
      const lift = side * (Math.sqrt(0.5 - x * x) - 0.5);
      el.style.width = el.style.height = `${side}px`;
      el.style.transform = `translate(${(u + 0.5) * gap - side / 2}px, ${-lift}px) rotate(${angle}deg)`;
    }
    scene.current?.blend(MODES[lo], MODES[hi], f);
    const near = Math.round(u);
    setActive((a) => {
      if (a !== near && drag.current?.moved) navigator.vibrate?.(4);
      return near;
    });
  }, []);

  const go = useCallback(
    (target: number) => {
      const r = roll.current;
      cancelAnimationFrame(r.raf);
      let { lo, hi, f } = r;
      if (target !== lo && target !== hi) {
        const from = f > 0.5 ? hi : lo;
        lo = Math.min(from, target);
        hi = Math.max(from, target);
        f = from === lo ? 0 : 1;
      }
      const goal = target === hi ? 1 : 0;
      if (reducedMotion()) return show(target, lo, hi, goal);
      const [u0, f0, start] = [r.u, f, performance.now()];
      const time = 460 + Math.abs(target - u0) * 170;
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / time));
        const e = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
        show(u0 + (target - u0) * e, lo, hi, f0 + (goal - f0) * e);
        if (t < 1) r.raf = requestAnimationFrame(tick);
      };
      r.raf = requestAnimationFrame(tick);
    },
    [show],
  );

  useEffect(() => {
    let gone = false;
    const sync = () => scene.current?.setActive(visible.current && !document.hidden);
    // The 3D code is its own file, so the page shows before it has arrived.
    // Month names are drawn with Allo, so wait for the font too.
    const font = document.fonts.load('600 52px "Allo"').catch(() => []);
    Promise.all([import("./scene"), font])
      .then(([{ createScene }]) => {
        if (gone || !stage.current) return;
        scene.current = createScene(stage.current, data.current.days, (i) => finnName(data.current.finnRepos[i]?.id ?? "FinnOS"), { onDay: setDay, onPick: setPick });
        const { lo, hi, f } = roll.current;
        scene.current.blend(MODES[lo], MODES[hi], f);
        sync();
      })
      .catch(() => setFailed(true));
    const seen = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
      sync();
    });
    if (stage.current) seen.observe(stage.current);
    const sized = new ResizeObserver(() => {
      const { u, lo, hi, f } = roll.current;
      show(u, lo, hi, f);
    });
    if (track.current) sized.observe(track.current);
    document.addEventListener("visibilitychange", sync);
    const timer = window.setInterval(() => {
      if (auto.current && visible.current && !document.hidden) go((Math.round(roll.current.u) + 1) % MODES.length);
    }, 7500);
    return () => {
      gone = true;
      window.clearInterval(timer);
      cancelAnimationFrame(roll.current.raf);
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener("visibilitychange", sync);
      scene.current?.dispose();
      scene.current = null;
    };
  }, [go, show]);

  useEffect(() => scene.current?.setDays(live.days), [live.days]);

  const down = (e: PointerEvent) => {
    auto.current = false;
    drag.current = { id: e.pointerId, x: e.clientX, u: roll.current.u, moved: false, lx: e.clientX, lt: performance.now(), v: 0 };
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved) {
      if (Math.abs(e.clientX - d.x) < 5) return;
      d.moved = true;
      d.x = e.clientX;
      cancelAnimationFrame(roll.current.raf);
      d.u = roll.current.u;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const gap = (track.current?.clientWidth ?? 1) / MODES.length;
    const now = performance.now();
    d.v = d.v * 0.6 + ((e.clientX - d.lx) / gap / Math.max(4, now - d.lt)) * 400;
    d.lx = e.clientX;
    d.lt = now;
    const u = Math.min(LAST, Math.max(0, d.u + (e.clientX - d.x) / gap));
    const lo = Math.min(LAST - 1, Math.floor(u));
    show(u, lo, lo + 1, u - lo);
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    if (d.moved) {
      const { u, lo, hi } = roll.current;
      go(Math.min(hi, Math.max(lo, Math.round(u + d.v * 0.12))));
      window.setTimeout(() => (drag.current = null), 0); // swallow the click that follows a drag
    } else drag.current = null;
  };
  const choose = (i: number) => {
    auto.current = false;
    if (!drag.current?.moved) go(i);
  };
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (active + step + MODES.length) % MODES.length;
    choose(next);
    e.currentTarget.querySelectorAll<HTMLButtonElement>("button")[next]?.focus();
  };

  const d = day !== null && MODES[active] === "year" ? live.days[day] : null;

  return (
    <div>
      <div className="relative">
        <div
          ref={stage}
          className="relative h-[clamp(190px,calc(100svh-28rem),250px)] w-full cursor-grab touch-pan-y select-none active:cursor-grabbing sm:h-[clamp(220px,calc(100svh-27rem),420px)]"
          role="img"
          aria-label={`Cubes built from ${live.contributions} contributions, arranged as: ${LABELS[active]}. Drag sideways to turn them, press and hold to collect them.`}
          onPointerDown={() => (auto.current = false)}
        >
          {failed && <p className="display flex h-full items-center justify-center">Oskar</p>}
        </div>

        {d && (
          <p className="pointer-events-none absolute inset-x-0 top-0 z-10 text-right tabular-nums" aria-live="polite">
            <strong className="subtitle">{formatDay(d.date)}</strong>
            <span className="block text-[0.95rem] sm:ml-2 sm:inline">
              {d.total} {d.total === 1 ? "contribution" : "contributions"}
              {d.finn > 0 && `, ${d.finn} in FinnOS`}
            </span>
          </p>
        )}

        {pick && (
          <div
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-ink px-3 py-2 text-sm whitespace-nowrap text-white tabular-nums"
            style={{ left: Math.max(88, Math.min(pick.x, (stage.current?.clientWidth ?? 0) - 88)), top: Math.max(40, pick.y - 30) }}
            role="status"
          >
            <strong className="font-semibold">{formatDay(pick.date)}</strong> · {pick.repo ?? "Other work"}
          </div>
        )}
      </div>

      <div className="mt-2 flex flex-col items-center gap-2">
        <div className="switch w-full max-w-[30rem]" role="radiogroup" aria-label="Arrange the cubes" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={keys}>
          <div ref={track} className="switch-track" aria-hidden="true">
            <div ref={roller} className="switch-cube" />
          </div>
          <div className="flex">
            {LABELS.map((label, i) => (
              <button
                key={label}
                type="button"
                role="radio"
                aria-checked={active === i}
                tabIndex={active === i ? 0 : -1}
                onClick={() => choose(i)}
                className={cn("min-h-11 min-w-0 flex-1 text-sm transition-colors duration-200", active === i ? "font-semibold text-ink" : "font-medium text-ink-2 hover:text-ink")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-center text-sm text-ink-2 tabular-nums">
          {live.contributions} contributions {live.period}. Blue is FinnOS.
        </p>
      </div>
    </div>
  );
}
