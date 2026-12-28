import { useEffect, useLayoutEffect, useRef, type PointerEvent } from "react";
import { reducedMotion } from "../lib/motion";
import { Chevron, CloseIcon } from "./Icons";

export type LightItem = { src: string; alt: string; w: number; h: number; title?: string; sub?: string };

type Props = { items: LightItem[]; index: number | null; origin: DOMRect | null; onChange: (i: number | null) => void };
type Gesture = { x0: number; y0: number; sx: number; sy: number; dist: number; s0: number; moved: boolean; onImage: boolean };

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function Lightbox({ items, index, origin, onChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const zoom = useRef({ s: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const g = useRef<Gesture | null>(null);
  const lastTap = useRef(0);
  const open = index !== null;
  const item = open ? items[index] : null;
  const many = items.length > 1;

  const apply = (animate = false) => {
    const el = img.current;
    if (!el) return;
    const { s, x, y } = zoom.current;
    el.style.transition = animate && !reducedMotion() ? "transform 250ms var(--ease)" : "none";
    el.style.transform = `translate(${x}px, ${y}px) scale(${s})`;
  };
  const reset = (animate = true) => {
    zoom.current = { s: 1, x: 0, y: 0 };
    apply(animate);
  };
  const step = (d: number) => index !== null && onChange((index + d + items.length) % items.length);

  // Open from the thumbnail's position, then settle in place
  useLayoutEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      document.body.style.overflow = "hidden";
      const f = frame.current;
      const target = img.current?.getBoundingClientRect();
      if (f && origin && target?.width && !reducedMotion()) {
        const s = origin.width / target.width;
        const tx = origin.left + origin.width / 2 - (target.left + target.width / 2);
        const ty = origin.top + origin.height / 2 - (target.top + target.height / 2);
        f.style.transition = "none";
        f.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
        f.getBoundingClientRect();
        requestAnimationFrame(() => {
          f.style.transition = "transform 280ms var(--ease)";
          f.style.transform = "";
        });
      }
    }
    if (!open && el.open) el.close();
    if (!open) document.body.style.overflow = "";
  }, [open, origin]);

  useEffect(() => reset(false), [index]);
  useEffect(() => () => void (document.body.style.overflow = ""), []);

  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    const { s, x, y } = zoom.current;
    if (pts.length === 1) g.current = { x0: x, y0: y, sx: e.clientX, sy: e.clientY, dist: 0, s0: s, moved: false, onImage: e.target === img.current };
    if (pts.length === 2 && g.current) {
      g.current = { ...g.current, x0: x, y0: y, sx: (pts[0].x + pts[1].x) / 2, sy: (pts[0].y + pts[1].y) / 2, dist: Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), s0: s, moved: true };
    }
  };

  const move = (e: PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId) || !g.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...pointers.current.values()];
    const G = g.current;
    const el = img.current!;
    if (pts.length >= 2) {
      const cx = (pts[0].x + pts[1].x) / 2;
      const cy = (pts[0].y + pts[1].y) / 2;
      const s = clamp((G.s0 * Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)) / G.dist, 1, 4);
      zoom.current = { s, x: G.x0 + cx - G.sx, y: G.y0 + cy - G.sy };
    } else {
      const dx = e.clientX - G.sx;
      const dy = e.clientY - G.sy;
      if (Math.hypot(dx, dy) > 8) G.moved = true;
      const { s } = zoom.current;
      if (s > 1) {
        const mx = (el.offsetWidth * (s - 1)) / 2;
        const my = (el.offsetHeight * (s - 1)) / 2;
        zoom.current = { s, x: clamp(G.x0 + dx, -mx, mx), y: clamp(G.y0 + dy, -my, my) };
      } else if (many) zoom.current = { s: 1, x: dx, y: 0 };
    }
    apply();
  };

  const up = (e: PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    const G = g.current;
    if (!G || pointers.current.size > 0) return;
    g.current = null;
    const { s, x } = zoom.current;
    if (!G.moved) {
      if (!G.onImage) return onChange(null);
      const now = performance.now();
      if (now - lastTap.current < 320) {
        if (s > 1) reset();
        else {
          const r = img.current!.getBoundingClientRect();
          zoom.current = { s: 2.5, x: (r.left + r.width / 2 - e.clientX) * 1.5, y: (r.top + r.height / 2 - e.clientY) * 1.5 };
          apply(true);
        }
        lastTap.current = 0;
      } else lastTap.current = now;
      return;
    }
    if (s <= 1.02) {
      if (many && Math.abs(x) > 60) step(x < 0 ? 1 : -1);
      else reset();
    }
  };

  const button = "press grid size-11 place-items-center rounded-full hover:bg-white/10";

  return (
    <dialog
      ref={dialog}
      className="lightbox"
      aria-label={item?.sub || item?.title || item?.alt || "Image"}
      onClose={() => onChange(null)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
    >
      {item && (
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-4 py-3">
            <span className="px-2 text-sm text-white/75 tabular-nums">{many ? `${index! + 1} of ${items.length}` : "Pinch or double-tap to zoom"}</span>
            <button type="button" className={button} onClick={() => onChange(null)} aria-label="Close">
              <CloseIcon />
            </button>
          </div>
          <div
            className="flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden px-3 select-none"
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          >
            <div ref={frame} className="flex max-h-full max-w-full items-center justify-center">
              <img
                ref={img}
                key={item.src}
                className="h-auto max-h-[calc(100dvh-9.5rem)] w-auto max-w-full rounded-lg will-change-transform"
                src={item.src}
                width={item.w}
                height={item.h}
                alt={item.alt}
                draggable={false}
              />
            </div>
          </div>
          <div className="flex min-h-[4.75rem] items-center justify-between gap-4 px-4 py-3">
            {many ? (
              <button type="button" className={button} onClick={() => step(-1)} aria-label="Previous">
                <Chevron left />
              </button>
            ) : (
              <span className="size-11" />
            )}
            <p className="min-w-0 text-center">
              {item.title && (
                <span className="block font-bold" lang="de">
                  {item.title}
                </span>
              )}
              {item.sub && <span className="block text-sm text-white/75">{item.sub}</span>}
            </p>
            {many ? (
              <button type="button" className={button} onClick={() => step(1)} aria-label="Next">
                <Chevron />
              </button>
            ) : (
              <span className="size-11" />
            )}
          </div>
        </div>
      )}
    </dialog>
  );
}
