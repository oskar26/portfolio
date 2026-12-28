import { useState, type MouseEvent } from "react";
import { ArrowOut, GitHubIcon } from "../components/Icons";
import { Img } from "../components/Img";
import { Half } from "../components/Logo";
import { Lightbox, type LightItem } from "../components/Lightbox";
import { Tr } from "../components/Tr";
import { links, sectionName, shot, translate } from "../data/content";
import { formatDate, formatSince } from "../lib/format";
import { useLive, type Article } from "../lib/live";
import { cn } from "../utils/cn";

const screens: LightItem[] = [
  { src: shot("pica"), w: 1200, h: 756, alt: "Pica editor with an article about the new school canteen", title: "Pica" },
  { src: shot("nach-discover"), w: 1100, h: 688, alt: "Overview of current tutoring offers", title: "Nachhilfebörse" },
  { src: shot("nach-chat"), w: 1100, h: 688, alt: "Chat between two students arranging a tutoring session", title: "Nachhilfebörse" },
];

/** One article. The newest one leads the page, like on a front page. */
function Story({ article, lead = false }: { article: Article; lead?: boolean }) {
  const [broken, setBroken] = useState(false);
  const english = translate(article.url);
  const section = sectionName(article.section);
  const picture = article.image && !broken && (
    <span className={cn("block overflow-hidden bg-white/10", lead ? "rounded-2xl" : "rounded-lg")}>
      <Img src={article.image.src} width={article.image.w} height={article.image.h} alt="" onError={() => setBroken(true)} />
    </span>
  );

  return (
    <a href={article.url} target="_blank" rel="noreferrer" className={cn("group block", !lead && "grid grid-cols-[1fr_6.5rem] items-start gap-4 sm:grid-cols-[1fr_9rem] lg:grid-cols-[1fr_7.5rem]")}>
      {lead && picture}
      <span className={cn("block", lead && "mt-4")}>
        <span className="block text-[0.8125rem] text-vox-2">{[section, formatDate(article.date)].filter(Boolean).join(", ")}</span>
        <span className={cn("mt-1 block transition-colors group-hover:text-vox-gold", lead ? "title" : "text-[1.0625rem] leading-snug font-semibold")} lang="de">
          {article.title}
        </span>
        {english && <span className={cn("mt-1 block leading-snug text-vox-2", lead ? "text-base" : "text-[0.8125rem]")}>{english}</span>}
      </span>
      {!lead && picture}
    </a>
  );
}

function FrontPage() {
  const { articles, articleCount } = useLive();
  const [lead, ...rest] = articles;

  return (
    <div>
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between md:gap-10">
        <div>
          <h2 id="vox-title">
            <img className="h-10 w-auto" src={shot("vox-logo")} width={620} height={122} alt="Vox Icari" />
          </h2>
          <p className="lead mt-4">The newspaper of my school. I founded it and I'm editor-in-chief.</p>
        </div>
        <a href={links.vox} target="_blank" rel="noreferrer" className="pill shrink-0 bg-vox-gold text-vox hover:bg-white">
          Read vox-icari.de <ArrowOut />
        </a>
      </div>

      {lead && (
        <>
          <p className="mt-8 flex justify-between gap-4 border-y border-vox-gold/45 py-2 text-sm text-vox-gold">
            <span>{articleCount} articles so far</span>
            <span>Latest on {formatSince(lead.date)}</span>
          </p>
          <div className="mt-6 grid gap-8 lg:grid-cols-[7fr_5fr] lg:gap-12">
            <Story article={lead} lead />
            <ul className="space-y-5">
              {rest.slice(0, 4).map((a) => (
                <li key={a.url} className="border-t border-white/15 pt-5 lg:first:border-0 lg:first:pt-0">
                  <Story article={a} />
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

export function School() {
  const [open, setOpen] = useState<number | null>(null);
  const [origin, setOrigin] = useState<DOMRect | null>(null);

  const screen = (i: number) => {
    const s = screens[i];
    return (
      <button
        type="button"
        className="block w-full cursor-zoom-in overflow-hidden rounded-2xl"
        aria-label={`Enlarge: ${s.alt}`}
        onClick={(e: MouseEvent<HTMLButtonElement>) => {
          setOrigin(e.currentTarget.querySelector("img")!.getBoundingClientRect());
          setOpen(i);
        }}
      >
        <Img src={s.src} width={s.w} height={s.h} alt={s.alt} />
      </button>
    );
  };

  return (
    <>
      <div className="wrap pt-6 md:pt-12">
        <h1 className="display">School</h1>
        <p className="lead mt-2 text-ink-2">My school paper and the tutoring exchange I built.</p>
      </div>

      <section id="vox" className="on-dark mt-6 bg-vox text-white md:mt-14" aria-labelledby="vox-title">
        <div className="wrap section">
          <FrontPage />

          <div className="mt-14 md:mt-20">
            <div className="grid gap-3 lg:grid-cols-[5fr_7fr] lg:gap-14">
              <h3 className="subtitle">Pica, a writing app for the newsroom</h3>
              <div>
              <p className="lead text-vox-2">A desktop app so our team can write for WordPress. Written in Rust, runs on FinnOS. Still in the works.</p>
              <a href={links.pica} target="_blank" rel="noreferrer" className="pill mt-5 border border-white/25 hover:border-white">
                <GitHubIcon className="size-4" />
                Pica on GitHub
                <ArrowOut />
              </a>
              </div>
            </div>
            <div className="mt-6">{screen(0)}</div>
          </div>
        </div>
      </section>

      <section id="nachhilfe" className="bg-nach text-nach-ink" aria-labelledby="nach-title">
        <div className="wrap section">
          <div className="grid gap-4 lg:grid-cols-[5fr_7fr] lg:gap-14">
            <div>
              <Half />
              <h2 id="nach-title" className="title">
                <Tr de="Nachhilfebörse" en="Tutoring exchange" />
              </h2>
            </div>
            <div>
              <p className="lead">Students tutoring students, run by our student council. Every account is checked in person.</p>
              <p className="mt-3 text-sm font-semibold text-nach-2">TypeScript · PHP · hosted in Germany</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <a href={links.nach} target="_blank" rel="noreferrer" className="pill bg-nach-ink text-white hover:bg-white hover:text-nach-ink">
                  Visit nachhilfe-sv.de <ArrowOut />
                </a>
                <a href={links.nachRepo} target="_blank" rel="noreferrer" className="pill border border-nach-ink/30 hover:border-nach-ink">
                  <GitHubIcon className="size-4" />
                  Source code
                  <ArrowOut />
                </a>
              </div>
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {screen(1)}
            {screen(2)}
          </div>
        </div>
      </section>

      <Lightbox items={screens} index={open} origin={origin} onChange={setOpen} />
    </>
  );
}
