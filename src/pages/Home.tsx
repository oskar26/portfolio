import { CubeField } from "../components/hero/CubeField";
import { ArrowRight } from "../components/Icons";
import { Img } from "../components/Img";
import { Tr } from "../components/Tr";
import { Half, Wave } from "../components/Logo";
import { Medal } from "../components/Medal";
import { icon, photo, selfPortraits, shot } from "../data/content";
import { ago, formatSince, num } from "../lib/format";
import { finnName, useLive } from "../lib/live";

export function Home() {
  return (
    <>
      <section className="pb-8 md:pb-12" aria-labelledby="home-title">
        <div className="wrap pt-5 md:pt-8">
          <h1 id="home-title" className="display max-w-4xl">
            Hi, I'm Oskar. I build software in Cologne.
          </h1>
          <p className="lead mt-3 text-ink-2">
            Right now mostly{" "}
            <a href="#/code/finnos" className="link font-semibold text-blue">
              FinnOS
            </a>
            .
          </p>
        </div>
        <div className="wrap mt-3 md:mt-5">
          <CubeField />
        </div>
      </section>

      <Wave className="block" />
      <FinnBand />
      <Projects />
      <PhotoTeaser />
      <SchoolTeaser />
    </>
  );
}

function FinnBand() {
  const live = useLive();

  return (
    <section className="on-dark mt-6 bg-ink text-paper md:mt-10" aria-labelledby="home-finnos">
      <div className="wrap grid gap-8 py-12 md:py-20 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-16">
        <div>
          <div className="flex items-center gap-3">
            <img className="size-8 md:size-10" src={icon("finnos.svg")} width={40} height={40} alt="" />
            <h2 id="home-finnos" className="display">
              FinnOS
            </h2>
          </div>
          <p className="lead mt-4">A Linux desktop with its own compositor, UI toolkit and apps. I'm one of its core developers.</p>
          <p className="mt-6 border-t border-white/15 pt-5 text-blue-soft tabular-nums">
            <span className="title block text-paper">
              <strong className="font-bold">{num(live.commits)}</strong> <span className="text-[0.7em] font-medium text-blue-soft">commits</span>
            </span>
            <span className="title block">
              <strong className="font-bold text-plus">+{num(live.added)}</strong> <strong className="font-bold text-minus">−{num(live.removed)}</strong>{" "}
              <span className="text-[0.7em] font-medium text-blue-soft">lines</span>
            </span>
            <span className="mt-2 block text-sm">since {formatSince(live.finnSince)}</span>
            {live.last && <span className="block text-sm">Last commit {ago(live.last.date)}, in {finnName(live.last.repo)}.</span>}
          </p>
          <a href="#/code/finnos" className="pill mt-6 bg-paper text-ink hover:bg-pale">
            My work on FinnOS
            <ArrowRight />
          </a>
        </div>
        <figure>
          <div className="-mx-4 sm:mx-0">
            <Img
              className="rounded-none sm:rounded-2xl"
              src={shot("finnos-handshake")}
              width={1400}
              height={788}
              alt="FinnOS desktop with Handshake, a file sharing app, showing nearby devices"
            />
          </div>
          <figcaption className="mt-2 text-sm text-blue-soft">Handshake, file sharing on FinnOS</figcaption>
        </figure>
      </div>
    </section>
  );
}

const card = "group flex flex-col rounded-2xl p-5 md:p-6";
const more = "mt-3 inline-flex items-center gap-1.5 text-[0.95rem] font-semibold";

/** 10 GB next to 200 MB, both bars to scale. */
export function Sizes() {
  return (
    <div className="tabular-nums" role="img" aria-label="10 gigabytes before, 200 megabytes after">
      <p className="text-[0.95rem] font-semibold">10 GB</p>
      <div className="mt-1.5 h-4 rounded-sm bg-blue-soft" />
      <p className="mt-4 text-[0.95rem] font-semibold">200 MB</p>
      <div className="mt-1.5 h-4 w-[2%] rounded-sm bg-paper" />
    </div>
  );
}

function FFCard() {
  return (
    <a href="#/code/fftoolbox" className={`${card} on-blue bg-blue text-white`}>
      <h3 className="subtitle">FFToolbox</h3>
      <p className="mt-1.5">Video files, fifty times smaller.</p>
      <div className="mt-auto pt-6">
        <Sizes />
      </div>
      <span className={`${more} mt-5`}>
        About FFToolbox <ArrowRight />
      </span>
    </a>
  );
}

function Projects() {
  return (
    <section className="wrap section" aria-labelledby="home-projects">
      <Half className="text-blue" />
      <h2 id="home-projects" className="title">
        More things I made
      </h2>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <a href="#/code/hain" className={`${card} bg-hain text-hain-ink sm:row-span-2`}>
          <h3 className="subtitle">Hain</h3>
          <p className="mt-1.5 text-hain-2">An AI assistant that never leaves your phone.</p>
          <span className={more}>
            About Hain <ArrowRight />
          </span>
          <div className="mx-auto mt-auto grid w-full max-w-[442px] grid-cols-2 gap-3 pt-5">
            <Img className="rounded-xl" src={shot("hain-chat")} width={420} height={911} alt="Hain's start screen with its mascot Pim" />
            <Img className="rounded-xl" src={shot("hain-tools")} width={420} height={911} alt="Hain answering a weather question" />
          </div>
        </a>

        <a href="#/code/procam" className={`${card} on-dark bg-ink text-white`}>
          <h3 className="subtitle">ProCam</h3>
          <p className="mt-1.5 text-blue-soft">RAW video on Android.</p>
          <span className={more}>
            About ProCam <ArrowRight />
          </span>
          <div className="mt-auto pt-5">
            <Img className="rounded-xl" src={shot("procam")} width={1400} height={636} alt="ProCam's viewfinder showing a mountain in the clouds" />
          </div>
        </a>

        <FFCard />

        <a href="#/code/zockbox" className={`${card} bg-pale text-ink sm:col-span-2`}>
          <h3 className="subtitle">Zockbox</h3>
          <p className="mt-1.5 text-ink-2">Party games in the browser. Join with a code.</p>
          <div className="mt-5 grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
            {[0, 1, 2, 3].map((i) => (
              <Img key={i} className="rounded-lg" src={shot(`zockbox-${i}`)} width={640} height={362} alt="" />
            ))}
          </div>
        </a>
      </div>
    </section>
  );
}

function PhotoTeaser() {
  return (
    <section className="border-t border-rule" aria-labelledby="home-photo">
      <div className="wrap section">
        <Half className="text-blue" />
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
          <h2 id="home-photo" className="title">
            Photography
          </h2>
          <a href="#/photo" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-blue">
            All photos <ArrowRight />
          </a>
        </div>
        <p className="mt-4 flex items-center gap-4 text-ink-2">
          <Medal className="h-20" />
          Third place for self-portraits, junge Welt 2026.
        </p>
        <div className="mt-5 flex flex-col gap-8 sm:flex-row sm:gap-4">
          {/* one height in a row: each picture takes width by its aspect ratio */}
          {selfPortraits.photos.map((p, i) => (
            <a key={p.file} href="#/photo" className="tr-host block min-w-0 sm:basis-0" style={{ flexGrow: p.w / p.h }}>
              <span className="block overflow-hidden rounded-xl bg-surface">
                <Img src={photo(p.file)} width={p.w} height={p.h} alt={p.alt} />
              </span>
              <span className="mt-2 flex gap-2 text-[0.9375rem] leading-snug font-semibold">
                <span className="font-medium text-ink-2 tabular-nums">
                  {i + 1}/{selfPortraits.photos.length}
                </span>
                <Tr de={p.de} en={p.en} hosted />
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function SchoolTeaser() {
  const [latest] = useLive().articles;
  return (
    <section className="wrap pb-12 md:pb-20" aria-label="School projects">
      <div className="grid gap-4 md:grid-cols-2">
        <a href="#/school" className="group flex flex-col rounded-2xl bg-vox p-5 text-white md:p-6">
          <img className="h-7 w-auto self-start" src={shot("vox-logo")} width={620} height={122} alt="Vox Icari" loading="lazy" />
          <p className="mt-4 text-[1.0625rem] leading-snug font-semibold">My school newspaper. I founded it and run it.</p>
          {latest && (
            <p className="mt-1.5 text-[0.95rem] leading-snug text-vox-2">
              Latest: <span lang="de">{latest.title}</span>
            </p>
          )}
          <span className={`${more} text-vox-gold`}>
            About the paper <ArrowRight />
          </span>
        </a>
        <a href="#/school/nachhilfe" className="tr-host group flex flex-col rounded-2xl bg-nach p-5 text-nach-ink md:p-6">
          <p className="text-[1.1875rem] leading-snug font-extrabold">
            <Tr de="Nachhilfebörse" en="Tutoring exchange" hosted />
          </p>
          <p className="mt-4 text-[1.0625rem] leading-snug font-semibold">Tutoring at my school. I built the platform.</p>
          <span className={more}>
            About the platform <ArrowRight />
          </span>
        </a>
      </div>
    </section>
  );
}
