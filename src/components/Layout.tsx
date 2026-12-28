import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { links } from "../data/content";
import type { Page } from "../lib/router";
import { cn } from "../utils/cn";
import { GitHubIcon, XIcon } from "./Icons";
import { Logo } from "./Logo";

const nav: { page: Page; label: string }[] = [
  { page: "code", label: "Code" },
  { page: "photo", label: "Photo & Film" },
  { page: "school", label: "School" },
];

function Social({ className }: { className?: string }) {
  const item = "press grid size-11 place-items-center rounded-full text-ink hover:bg-surface";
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

export function Header({ page, logoColor }: { page: Page; logoColor: string }) {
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
    <header className="site-header h-14" data-scrolled={scrolled || undefined} style={{ "--o-top": logoColor } as CSSProperties}>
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

export function Footer() {
  return (
    <footer className="border-t border-rule">
      <div className="wrap flex flex-col gap-3 py-8 md:flex-row md:items-end md:justify-between md:py-14">
        <div>
          <div className="flex items-start justify-between gap-4">
            <p className="title">Say hi.</p>
            <Social className="-mt-2 -mr-2.5 flex sm:hidden" />
          </div>
          <p className="mt-2 text-ink-2">Message me on X.</p>
        </div>
        <p className="text-sm text-ink-2">
          Made in Cologne. Set in{" "}
          <a className="link" href="https://allo.joshpuckett.me/" target="_blank" rel="noreferrer">
            Allo
          </a>
          .
        </p>
      </div>
    </footer>
  );
}
