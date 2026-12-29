import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { links } from "../data/content";
import { useSeen } from "../lib/motion";
import type { Page } from "../lib/router";
import { cn } from "../utils/cn";
import { GitHubIcon, XIcon } from "./Icons";
import { Logo, Mark } from "./Logo";

const nav: { page: Page; label: string }[] = [
  { page: "code", label: "Code" },
  { page: "photo", label: "Photography" },
  { page: "school", label: "School" },
];

function Social({ className, tone = "text-ink hover:bg-surface" }: { className?: string; tone?: string }) {
  const item = cn("press grid size-11 place-items-center rounded-full", tone);
  return (
    <div className={cn("flex", className)}>
      <a className={item} href={links.github} target="_blank" rel="noreferrer" aria-label="Oskar on GitHub">
        <GitHubIcon />
      </a>
      <a className={item} href={links.x} target="_blank" rel="noreferrer" aria-label="Oskar on X">
        <XIcon className="size-[1.05rem]" />
      </a>
    </div>
  );
}

export function Header({ page }: { page: Page }) {
  const navRef = useRef<HTMLElement>(null);
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [split, setSplit] = useState(false);

  // The blue stroke under the current page glides to the new word
  useLayoutEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;
    const measure = () => {
      const a = navEl.querySelector<HTMLElement>('[aria-current="page"]');
      if (!a) return setBar((b) => (b ? { left: Math.min(b.left, navEl.clientWidth), width: 0 } : null));
      // offsetLeft is relative to the nav, which is the positioned parent
      const label = a.querySelector("span")!;
      setBar({ left: label.offsetLeft, width: label.offsetWidth });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(navEl);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, [page]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="site-header h-14" data-scrolled={scrolled || undefined}>
      <div className="wrap flex h-full items-center gap-3 sm:gap-5 md:gap-8">
        <a
          href="#/"
          aria-current={page === "" ? "page" : undefined}
          className={cn("logo-link flex shrink-0 items-center py-1.5", split && "split")}
          onPointerDown={(e) => e.pointerType !== "mouse" && setSplit(true)}
          onAnimationEnd={() => setSplit(false)}
        >
          <Logo className="logo h-6 w-auto md:h-7" />
        </a>
        <nav ref={navRef} aria-label="Main" className="relative flex items-center">
          {nav.map((n) => (
            <a
              key={n.page}
              href={`#/${n.page}`}
              aria-current={page === n.page ? "page" : undefined}
              className={cn(
                "inline-flex h-11 items-center px-2 text-sm whitespace-nowrap transition-colors duration-200 md:px-3 md:text-[0.95rem]",
                page === n.page ? "font-semibold text-ink" : "font-medium text-ink-2 hover:text-ink",
              )}
            >
              <span>{n.label}</span>
            </a>
          ))}
          {bar && <span aria-hidden="true" className="nav-bar" style={{ left: bar.left, width: bar.width, opacity: bar.width ? 1 : 0 }} />}
        </nav>
        <Social className="-mr-2.5 ml-auto hidden sm:flex" />
      </div>
    </header>
  );
}

/** Blue ground, the big O cut off by the right edge. Its halves part once when it comes into view. */
export function Footer() {
  const [ref, seen] = useSeen<HTMLElement>(0.5);
  const social = "text-white hover:bg-white/15";
  return (
    <footer ref={ref} className="on-blue relative overflow-hidden bg-blue text-white">
      <Mark
        top="#B5C0FF"
        bottom="#FBFCFF"
        className={cn("big-mark pointer-events-none absolute -right-16 -bottom-24 h-64 w-auto md:-right-24 md:-bottom-32 md:h-[30rem]", seen && "part")}
      />
      <div className="wrap relative flex min-h-[20rem] flex-col justify-between gap-12 py-10 md:min-h-[26rem] md:py-16">
        <div>
          <p className="huge">Say hi.</p>
          <p className="mt-3 text-[1.0625rem]">
            <a className="link font-semibold" href={`mailto:${links.email}`}>
              {links.email}
            </a>
          </p>
          <Social className="-ml-2.5 mt-3" tone={social} />
        </div>
        <p className="max-w-[55%] text-sm">
          Made in Cologne.
          <span className="block">
            Set in{" "}
            <a className="link" href="https://allo.joshpuckett.me/" target="_blank" rel="noreferrer">
              Allo
            </a>
            .
          </span>
          <a className="link mt-3 inline-block" href="#/privacy">
            Privacy
          </a>
        </p>
      </div>
    </footer>
  );
}
