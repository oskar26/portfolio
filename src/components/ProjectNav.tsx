import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { reducedMotion } from "../lib/motion";
import { cn } from "../utils/cn";

const projects = [
  { id: "finnos", label: "FinnOS" },
  { id: "hain", label: "Hain" },
  { id: "procam", label: "ProCam" },
  { id: "zockbox", label: "Zockbox" },
  { id: "fftoolbox", label: "FFToolbox" },
  { id: "github", label: "GitHub" },
];

/** Sticks under the header while you read the projects. The blue stroke follows the one in view. */
export function ProjectNav() {
  const scroller = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(projects[0].id);
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const sections = projects.map((p) => document.getElementById(p.id)).filter((el): el is HTMLElement => Boolean(el));
    let raf = 0;
    const check = () => {
      raf = 0;
      // Just under the two sticky bars, so a section counts once its title arrives
      // A little below the sticky bars, so a section counts as soon as its title arrives
      const line = 56 + 44 + 36;
      let now = projects[0].id;
      for (const el of sections) if (el.getBoundingClientRect().top <= line) now = el.id;
      setCurrent(now);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useLayoutEffect(() => {
    const list = row.current;
    const box = scroller.current;
    if (!list || !box) return;
    const measure = () => {
      const link = list.querySelector<HTMLElement>('[aria-current="location"]');
      const label = link?.querySelector("span");
      if (!link || !label) return;
      setBar({ left: label.offsetLeft, width: label.offsetWidth });
      if (box.scrollWidth > box.clientWidth + 4) {
        box.scrollTo({ left: Math.max(0, link.offsetLeft - (box.clientWidth - link.offsetWidth) / 2), behavior: reducedMotion() ? "auto" : "smooth" });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [current]);

  return (
    <nav aria-label="Projects" className="project-nav">
      <div ref={scroller} className="no-bar overflow-x-auto">
        <div ref={row} className="relative mx-auto flex w-max min-w-full px-2 sm:justify-center sm:px-0">
          {projects.map((p) => (
            <a
              key={p.id}
              href={`#/code/${p.id}`}
              aria-current={current === p.id ? "location" : undefined}
              className={cn(
                "inline-flex h-11 shrink-0 items-center px-3 text-sm whitespace-nowrap transition-colors duration-200",
                current === p.id ? "font-semibold text-ink" : "font-medium text-ink-2 hover:text-ink",
              )}
            >
              <span>{p.label}</span>
            </a>
          ))}
          {bar && <span aria-hidden="true" className="nav-bar" style={{ left: bar.left, width: bar.width }} />}
        </div>
      </div>
    </nav>
  );
}
