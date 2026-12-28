import { useEffect, useRef, useState, type RefObject } from "react";

export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** True once the element has been on screen. */
export function useSeen<T extends Element>(threshold = 0.35): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [seen, threshold]);
  return [ref, seen];
}

/** Image that fades in once loaded. Keeps its own aspect ratio through width and height. */
export function useLoaded() {
  const [loaded, setLoaded] = useState(false);
  const ref = (el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth) setLoaded(true);
  };
  return { loaded, ref, onLoad: () => setLoaded(true) };
}

/** A number that glides to its new value. */
export function useTween(value: number, ms = 300) {
  const [shown, setShown] = useState(value);
  const at = useRef(value);
  useEffect(() => {
    if (reducedMotion()) {
      at.current = value;
      setShown(value);
      return;
    }
    const from = at.current;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      at.current = from + (value - from) * (1 - (1 - t) ** 3);
      setShown(at.current);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return Math.round(shown);
}
