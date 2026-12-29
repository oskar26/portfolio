import { useEffect, useRef, useState } from "react";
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

/** Sticks under the header while you read the projects. Chips, so it does not read as a second header. */
export function ProjectNav() {
  const scroller = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(projects[0].id);
  const nav = useRef<HTMLElement>(null);
  const [stuck, setStuck] = useState(false);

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
      // Once the row sits under the header, the header's glass grows down behind it
      if (nav.current) setStuck(nav.current.getBoundingClientRect().top <= 57);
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

  // Narrow screens scroll the row, so keep the current chip in view
  useEffect(() => {
    const box = scroller.current;
    const link = box?.querySelector<HTMLElement>('[aria-current="location"]');
    if (!box || !link || box.scrollWidth <= box.clientWidth + 4) return;
    box.scrollTo({ left: Math.max(0, link.offsetLeft - (box.clientWidth - link.offsetWidth) / 2), behavior: reducedMotion() ? "auto" : "smooth" });
  }, [current]);

  return (
    <nav ref={nav} aria-label="Projects" className="project-nav" data-stuck={stuck || undefined}>
      <div ref={scroller} className="wrap no-bar project-row">
        {projects.map((p) => (
          <a
            key={p.id}
            href={`#/code/${p.id}`}
            aria-current={current === p.id ? "location" : undefined}
            className={cn(
              "press inline-flex h-8 shrink-0 items-center rounded-full px-3 text-[0.8125rem] font-semibold whitespace-nowrap md:text-sm",
              current === p.id ? "bg-blue text-white" : "bg-pale text-ink",
            )}
          >
            <span>{p.label}</span>
          </a>
        ))}
      </div>
    </nav>
  );
}
