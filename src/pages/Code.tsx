import { useState, type ReactNode } from "react";
import { ContributionGrid } from "../components/ContributionGrid";
import { FinnActivity } from "../components/FinnActivity";
import { ProjectNav } from "../components/ProjectNav";
import { ArrowOut, GitHubIcon } from "../components/Icons";
import { Img } from "../components/Img";
import { Half } from "../components/Logo";
import { Sizes } from "./Home";
import { Lightbox, type LightItem } from "../components/Lightbox";
import { hiddenRepos, links, repoNames, repoNotes, shot } from "../data/content";
import { ago } from "../lib/format";
import { useLive } from "../lib/live";

function Out({ href, children, className }: { href: string; children: ReactNode; className: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`pill ${className}`}>
      {children}
      <ArrowOut />
    </a>
  );
}

export function Code() {
  return (
    <>
      <div className="wrap pt-6 pb-8 md:pt-12 md:pb-12">
        <h1 className="display">Code</h1>
        <p className="lead mt-2 text-ink-2">
          Current work and past projects. Mostly open source.
        </p>
      </div>
      <ProjectNav />

      <FinnOS />
      <Hain />
      <ProCam />
      <Zockbox />
      <FFToolbox />
      <GitHubProfile />
    </>
  );
}

const finnScreens: LightItem[] = [
  { src: shot("finnos-handshake"), w: 1400, h: 788, alt: "Handshake on the FinnOS desktop with a ring of nearby devices", title: "Handshake", sub: "File sharing on FinnOS" },
  { src: shot("flourish-newtab"), w: 1100, h: 688, alt: "Flourish's new tab page with a search field and favourites", title: "Flourish", sub: "Experimental browser" },
];

function FinnOS() {
  const [open, setOpen] = useState<number | null>(null);
  const [origin, setOrigin] = useState<DOMRect | null>(null);
  const out = (href: string, name: string) => (
    <a className="link font-semibold text-paper" href={href} target="_blank" rel="noreferrer">
      {name}
    </a>
  );

  return (
    <section id="finnos" className="on-dark bg-ink text-paper" aria-labelledby="finnos-title">
      <div className="wrap section">
        <div className="grid gap-4 lg:grid-cols-[5fr_7fr] lg:gap-14">
          <div>
            <Half className="text-blue" />
            <h2 id="finnos-title" className="display">
              FinnOS
            </h2>
          </div>
          <div>
            <p className="lead">
              A desktop Linux operating system, made by a small team at Finn Technologies. I'm one of the core developers, and it's my main
              focus right now.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Out href={links.finnos} className="bg-paper text-ink hover:bg-pale">
                <GitHubIcon className="size-4" />
                FinnOS on GitHub
              </Out>
              <Out href={links.finnOrg} className="border border-white/25 hover:border-white">
                Finn Technologies
              </Out>
            </div>
          </div>
        </div>

        <div className="mt-12 md:mt-16">
          <FinnActivity />
        </div>

        <div className="mt-12 md:mt-16">
          <div className="grid gap-3 lg:grid-cols-[5fr_7fr] lg:gap-14">
            <h3 className="subtitle">A few things I worked on</h3>
            <ul className="space-y-1.5 text-blue-soft">
              <li>Login, user accounts and Settings</li>
              <li>The terminal and the viewer</li>
              <li>Wi-Fi and firmware for older Macs</li>
              <li>{out(links.share, "Handshake")}, for sharing files</li>
              <li>{out(links.flourish, "Flourish")}, an experimental browser I'm working on right now</li>
            </ul>
          </div>
          <div className="mt-8 grid grid-cols-1 items-start gap-5 sm:grid-cols-2 sm:gap-4">
            {finnScreens.map((s, i) => (
              <figure key={s.src} className="min-w-0">
                <button
                  type="button"
                  className="block w-full cursor-zoom-in overflow-hidden rounded-xl"
                  aria-label={`Enlarge: ${s.alt}`}
                  onClick={(e) => {
                    setOrigin(e.currentTarget.querySelector("img")!.getBoundingClientRect());
                    setOpen(i);
                  }}
                >
                  <Img src={s.src} width={s.w} height={s.h} alt={s.alt} />
                </button>
                <figcaption className="mt-2 text-sm text-blue-soft">
                  {s.title} · {s.sub}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
      <Lightbox items={finnScreens} index={open} origin={origin} onChange={setOpen} />
    </section>
  );
}

function Hain() {
  const { projects } = useLive();
  return (
    <section id="hain" className="overflow-hidden bg-hain text-hain-ink" aria-labelledby="hain-title">
      <div className="wrap section grid gap-8 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-14">
        <div>
          <Half className="text-hain-accent" />
          <h2 id="hain-title" className="title">
            Hain
          </h2>
          <p className="lead mt-4">
            A private AI assistant for Android. The model runs on the phone itself, so there is no account and nothing goes to a
            server.
          </p>
          <p className="mt-4 text-sm font-semibold text-hain-2">
            Kotlin · alpha · over {Math.floor(projects.hain / 100) * 100} commits · GPL-3.0
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Out href={links.hainSite} className="bg-hain-ink text-white hover:bg-hain-accent">
              Website
            </Out>
            <Out href={links.hain} className="border border-hain-ink/25 hover:border-hain-ink">
              GitHub
            </Out>
            <Out href={links.hainApk} className="border border-hain-ink/25 hover:border-hain-ink">
              Nightly APK
            </Out>
          </div>
        </div>
        <div className="grid grid-cols-3 items-end gap-3 sm:gap-5">
          <img className="h-auto w-full rounded-[1.1rem] sm:rounded-[1.6rem]" src={shot("hain-pim")} width={420} height={911} alt="Pim introducing himself during setup" loading="lazy" />
          <img className="h-auto w-full rounded-[1.1rem] sm:rounded-[1.6rem]" src={shot("hain-chat")} width={420} height={911} alt="Hain's start screen with suggestions" loading="lazy" />
          <img className="h-auto w-full rounded-[1.1rem] sm:rounded-[1.6rem]" src={shot("hain-tools")} width={420} height={911} alt="Hain answering a question with weather data" loading="lazy" />
        </div>
      </div>
    </section>
  );
}

function ProCam() {
  return (
    <section id="procam" className="on-dark bg-ink text-white" aria-labelledby="procam-title">
      <div className="wrap section grid gap-8 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-14">
        <div>
          <Half className="text-blue" />
          <h2 id="procam-title" className="title">
            ProCam
          </h2>
          <p className="lead mt-4">
            A RAW video camera for Android. It reads the sensor's frames directly, develops them on the GPU and records 10-bit HEVC
            with gyro stabilization and 14 log profiles.
          </p>
          <p className="mt-3 text-blue-soft">A fork of VidUltra by Pixelgamer4k that I've developed further.</p>
          <Out href={links.procam} className="mt-6 bg-paper text-ink hover:bg-pale">
            <GitHubIcon className="size-4" />
            ProCam on GitHub
          </Out>
        </div>
        <img className="shot" src={shot("procam")} width={1400} height={636} alt="ProCam's recording screen with exposure, shutter and white balance readouts" loading="lazy" />
      </div>
    </section>
  );
}

function Zockbox() {
  const games: [string, string][] = [
    ["Mach's Meme", "Same template for everyone, funniest caption wins."],
    ["Wikirennen", "Race from one Wikipedia article to another by links only."],
    ["Kritzel-Duell", "One person draws, everyone else guesses."],
    ["Krakelpost", "Telephone with drawings: sentence, picture, sentence."],
  ];
  return (
    <section id="zockbox" className="bg-pale" aria-labelledby="zock-title">
      <div className="wrap section">
        <div className="grid gap-6 lg:grid-cols-[5fr_7fr] lg:gap-14">
          <div>
            <Half className="text-blue" />
            <h2 id="zock-title" className="title">
              Zockbox
            </h2>
          </div>
          <div>
            <p className="lead">
              Free party games in the browser. Open a lobby, send your friends the four-letter code and play. No account, no download,
              and the statistics stay on your own device.
            </p>
            <p className="mt-3 text-sm font-semibold text-ink-2">JavaScript · WebRTC · installable as an app</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Out href={links.zockboxSite} className="bg-ink text-white hover:bg-blue">
                Play now
              </Out>
              <Out href={links.zockbox} className="border border-ink/20 hover:border-ink">
                GitHub
              </Out>
            </div>
          </div>
        </div>
        <ul className="mt-8 grid gap-x-4 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
          {games.map(([name, text], i) => (
            <li key={name}>
              <img className="shot" src={shot(`zockbox-${i}`)} width={640} height={362} alt="" loading="lazy" />
              <h3 className="subtitle mt-2.5" lang="de">
                {name}
              </h3>
              <p className="mt-1 text-[0.95rem] leading-snug text-ink-2">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function FFToolbox() {
  return (
    <section id="fftoolbox" className="on-dark on-blue bg-blue text-white" aria-labelledby="ff-title">
      <div className="wrap section grid gap-10 lg:grid-cols-[5fr_7fr] lg:items-center lg:gap-14">
        <div>
          <Half />
          <h2 id="ff-title" className="title">
            FFToolbox
          </h2>
          <p className="lead mt-4">
            DaVinci Resolve exported a three minute 4K clip as a 10 GB ProRes file. FFToolbox turns it into about 200 MB of H.264
            that I can actually send.
          </p>
          <p className="mt-3">
            Pick a file, pick a preset. It detects hardware encoders, can aim for an exact file size in two passes and never
            overwrites anything.
          </p>
          <p className="mt-4 text-sm font-semibold">Python · FFmpeg · Rich · MIT</p>
          <Out href={links.fftoolbox} className="mt-6 bg-paper text-blue hover:bg-pale">
            <GitHubIcon className="size-4" />
            FFToolbox on GitHub
          </Out>
        </div>
        <div>
          <p className="huge" aria-hidden="true">
            10 GB <span className="text-blue-soft">→</span> 200 MB
          </p>
          <div className="mt-8">
            <Sizes />
          </div>
        </div>
      </div>
    </section>
  );
}

function GitHubProfile() {
  const repos = useLive()
    .repos.filter((r) => !hiddenRepos.includes(r.name))
    .sort((a, b) => (b.pushed ?? "").localeCompare(a.pushed ?? ""));

  return (
    <section id="github" aria-labelledby="github-title">
      <div className="wrap section">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img className="size-12 rounded-xl" src={shot("avatar")} width={64} height={64} alt="" />
            <div>
              <h2 id="github-title" className="subtitle">
                oskar26 on GitHub
              </h2>
              <p className="text-ink-2">Member since October 2023</p>
            </div>
          </div>
          <Out href={links.github} className="bg-ink text-white hover:bg-blue">
            <GitHubIcon className="size-4" />
            Open profile
          </Out>
        </div>

        <div className="mt-8">
          <ContributionGrid />
          <p className="mt-3 max-w-3xl text-sm text-ink-3">
            Includes FinnOS commits made with a local email.
          </p>
        </div>

        <ul className="mt-10 border-t border-rule">
          {repos.map((r) => (
            <li key={r.name} className="border-b border-rule">
              <a
                href={`${links.github}/${r.name}`}
                target="_blank"
                rel="noreferrer"
                className="group grid grid-cols-[1fr_auto] items-center gap-x-6 py-3.5 sm:grid-cols-[13rem_1fr_auto_auto]"
              >
                <span className="text-[1.0625rem] font-bold transition-colors group-hover:text-blue">{repoNames[r.name] ?? r.name}</span>
                <span className="col-start-1 text-ink-2 sm:col-start-auto">{repoNotes[r.name] ?? r.description}</span>
                <span className="col-start-1 text-sm text-ink-3 sm:col-start-auto sm:text-right">
                  {[r.language, r.pushed && `updated ${ago(r.pushed)}`].filter(Boolean).join(", ")}
                </span>
                <ArrowOut className="col-start-2 row-start-1 size-4 text-ink-3 group-hover:text-blue sm:col-start-auto sm:row-start-auto" />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
