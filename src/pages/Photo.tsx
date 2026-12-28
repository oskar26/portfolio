import { useEffect, useRef, useState } from "react";
import { Img } from "../components/Img";
import { Lightbox, type LightItem } from "../components/Lightbox";
import { ArrowRight } from "../components/Icons";
import { Medal } from "../components/Medal";
import { Tr } from "../components/Tr";
import { allPhotos, otherSeries, photo, selfPortraits, shot, type Photo, type Series } from "../data/content";

const GAP = 16;

/** Split a series into rows of equal height, choosing the split whose rows come closest to the target height. */
function rows(photos: Photo[], width: number): Photo[][] {
  const target = Math.min(360, Math.max(220, width * 0.32));
  const splits = (n: number): number[][] => (n === 0 ? [[]] : Array.from({ length: n }, (_, i) => i + 1).flatMap((k) => splits(n - k).map((r) => [k, ...r])));
  let best: Photo[][] = [photos];
  let bestCost = Infinity;
  for (const split of splits(photos.length)) {
    let i = 0;
    let cost = 0;
    const out: Photo[][] = [];
    for (const k of split) {
      const row = photos.slice(i, (i += k));
      const h = (width - GAP * (row.length - 1)) / row.reduce((a, p) => a + p.w / p.h, 0);
      cost += Math.abs(h - target);
      out.push(row);
    }
    if (cost < bestCost) [best, bestCost] = [out, cost];
  }
  return best;
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** The self-portraits are one series, so its pictures are numbered. */
const number = (p: Photo) => {
  const i = selfPortraits.photos.indexOf(p);
  return i < 0 ? "" : `${i + 1}/${selfPortraits.photos.length}`;
};
const items: LightItem[] = allPhotos.map((p) => ({ src: photo(p.file), alt: p.alt, w: p.w, h: p.h, title: `${number(p)} ${p.de}`.trim(), sub: p.en }));
const words = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];

export function PhotoPage() {
  const [open, setOpen] = useState<number | null>(null);
  const [origin, setOrigin] = useState<DOMRect | null>(null);
  const [ref, width] = useWidth();
  const wide = width >= 560;

  const figure = (p: Photo) => (
    <figure key={p.file} className="min-w-0" style={wide ? { flex: `${p.w / p.h} 1 0%` } : undefined}>
      <button
        type="button"
        onClick={(e) => {
          setOrigin(e.currentTarget.querySelector("img")!.getBoundingClientRect());
          setOpen(allPhotos.indexOf(p));
        }}
        className="block w-full cursor-zoom-in overflow-hidden rounded-lg bg-surface"
        aria-label={`Enlarge: ${p.en}`}
      >
        <Img src={photo(p.file)} width={p.w} height={p.h} alt={p.alt} />
      </button>
      <figcaption className="mt-2 flex gap-2 text-[0.9375rem] leading-snug font-semibold whitespace-nowrap">
        {number(p) && <span className="font-medium text-ink-2 tabular-nums">{number(p)}</span>}
        <Tr de={p.de} en={p.en} />
      </figcaption>
    </figure>
  );

  const series = (s: Series) =>
    wide ? (
      <div className="flex flex-col gap-4">
        {rows(s.photos, width).map((row, i) => (
          <div key={i} className="flex gap-4">
            {row.map(figure)}
          </div>
        ))}
      </div>
    ) : (
      <div className="flex flex-col gap-8">{s.photos.map(figure)}</div>
    );

  return (
    <>
      <div className="wrap pt-6 md:pt-12" ref={ref}>
        <h1 className="display">Photo &amp; Film</h1>
        <p className="lead mt-2 text-ink-2">People, protests and everyday life in Cologne.</p>
        <p className="lead mt-1 text-ink-2">
          I submitted all {words[allPhotos.length] ?? allPhotos.length} photos to the junge Welt photo competition 2026.
        </p>
      </div>

      <section className="wrap mt-8 md:mt-14" aria-labelledby="award-title">
        <div className="mb-6 flex items-center gap-5 md:gap-6">
          <Medal className="h-28 md:h-32" />
          <div>
            <h2 id="award-title" className="title">
              <Tr de={selfPortraits.de} en={selfPortraits.en} />
            </h2>
            <p className="mt-1.5 leading-snug font-semibold text-bronze">Third place, junge Welt photo competition 2026</p>
          </div>
        </div>
        {series(selfPortraits)}
      </section>

      {otherSeries.map((s) => (
        <section key={s.id} className="wrap mt-12 md:mt-16" aria-label={s.en}>
          <h2 className="title mb-4">
            <Tr de={s.de} en={s.en} />
          </h2>
          {series(s)}
        </section>
      ))}

      <section className="on-dark mt-12 bg-cam text-white md:mt-20" aria-labelledby="film-title">
        <div className="wrap section grid gap-6 md:grid-cols-[5fr_7fr] md:items-center md:gap-12">
          <div>
            <h2 id="film-title" className="title">
              Film
            </h2>
            <p className="mt-2 text-cam-2">I build my own tools for it.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a href="#/code/procam" className="pill bg-white text-cam hover:bg-cam-red">
                ProCam <ArrowRight />
              </a>
              <a href="#/code/fftoolbox" className="pill border border-white/25 hover:border-white">
                FFToolbox <ArrowRight />
              </a>
            </div>
          </div>
          <Img className="rounded-2xl" src={shot("procam")} width={1400} height={636} alt="ProCam viewfinder" />
        </div>
      </section>

      <Lightbox items={items} index={open} origin={origin} onChange={setOpen} />
    </>
  );
}
