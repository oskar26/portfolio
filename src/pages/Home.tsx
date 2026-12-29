import type { ReactNode } from "react";
import { CubeField } from "../components/hero/CubeField";
import { ArrowRight } from "../components/Icons";
import { Img } from "../components/Img";
import { Half, Wave } from "../components/Logo";
import { Medal } from "../components/Medal";
import { Tr } from "../components/Tr";
import { links, photo, shot } from "../data/content";

export function Home() {
  return (
    <>
      <section className="pb-8 md:pb-12" aria-labelledby="home-title">
        <div className="wrap pt-5 md:pt-8">
          <h1 id="home-title" className="display">
            I build software in Cologne.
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
      <About />
      <Doors />
    </>
  );
}

function About() {
  return (
    <section className="wrap section" aria-labelledby="about-title">
      <Half className="text-blue" />
      <div className="grid gap-4 lg:grid-cols-[5fr_7fr] lg:gap-14">
        <h2 id="about-title" className="title">
          About
        </h2>
        <div>
          <p className="subtitle max-w-xl">I'm Oskar, 15, from Cologne. I build software, take photos and run my school newspaper.</p>
          <a href={`mailto:${links.email}`} className="pill mt-6 bg-ink text-white hover:bg-blue">
            {links.email}
          </a>
        </div>
      </div>
    </section>
  );
}

/** One picture and one line for each page. The details live there. */
function Door({ href, title, line, children }: { href: string; title: string; line: ReactNode; children: ReactNode }) {
  return (
    <a href={href} className="tr-host group flex flex-col">
      <span className="block aspect-video overflow-hidden rounded-xl bg-surface">{children}</span>
      <span className="subtitle mt-3 flex items-center gap-2 group-hover:text-blue">
        {title} <ArrowRight />
      </span>
      <span className="mt-1 text-[0.95rem] leading-snug text-ink-2">{line}</span>
    </a>
  );
}

function Doors() {
  return (
    <nav className="wrap grid gap-8 pb-14 sm:grid-cols-3 sm:gap-4 md:pb-24" aria-label="More">
      <Door href="#/code" title="Code" line="FinnOS, Hain, ProCam and more.">
        <Img className="h-full object-cover object-left-top" src={shot("finnos-handshake")} width={1400} height={788} alt="" />
      </Door>
      <Door
        href="#/photo"
        title="Photography"
        line={
          <span className="flex items-center gap-2.5">
            <Medal className="h-10 shrink-0" />
            Third place, junge Welt 2026.
          </span>
        }
      >
        <Img className="h-full object-cover" src={photo("kiez-1")} width={1500} height={891} alt="" />
      </Door>
      <Door href="#/school" title="School" line="My newspaper and our tutoring exchange.">
        <span className="grid h-full grid-rows-2">
          <span className="grid place-items-center bg-vox">
            <img className="h-7 w-auto" src={shot("vox-logo")} width={620} height={122} alt="Vox Icari" />
          </span>
          <span className="grid place-items-center bg-nach text-lg font-extrabold text-nach-ink">
            <Tr de="Nachhilfebörse" en="Tutoring exchange" hosted />
          </span>
        </span>
      </Door>
    </nav>
  );
}
