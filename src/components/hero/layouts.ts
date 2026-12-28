import { bitmapWord, solve, type Place } from "./letters";
import { logoCells } from "./logoCells";

export type Cube = { day: number; k: number; finn: boolean };

export type Layout = {
  /** One place per cube, in the order of the cubes */
  places: Place[];
  /** How the board is held: tilted away from the viewer and turned */
  tilt: number;
  yaw: number;
  /** Edge of a cube, height of one level */
  size: number;
  level: number;
  /** Extra points the camera has to keep in view */
  frame?: Place[];
  /** Camera: how far each cube travels when the shutter closes */
  travel?: { x: number; y: number }[];
  /** How deep a block is, in cube edges */
  depth?: number;
  /** 0 for cubes that are hidden inside another one */
  show?: number[];
  /** Name: which half of the O a cube belongs to, 1 is the upper one */
  half?: number[];
};

const P = Math.PI;
const byX = (a: Place, b: Place) => a.x - b.x || b.y - a.y;

/** n cubes on the given places. Once every place is taken, the next level starts. */
const stack = (places: Place[], n: number): Place[] =>
  Array.from({ length: n }, (_, i) => ({ ...places[i % places.length], z: places[i % places.length].z + Math.floor(i / places.length) }));

/** Hands the blue places to the FinnOS cubes and the rest to all others, both in order of date. */
function deal(cubes: Cube[], finns: Place[], others: Place[]): Place[] {
  let f = 0;
  let o = 0;
  return cubes.map((c) => (c.finn ? finns[f++] : others[o++]));
}

const counts = (cubes: Cube[]) => {
  const finn = cubes.filter((c) => c.finn).length;
  return { finn, other: cubes.length - finn };
};

/* ---------- Name: the logo itself. The blue half of the O carries FinnOS commits ---------- */

export function nameLayout(cubes: Cube[]): Layout {
  const { finn, other } = counts(cubes);
  const cells = logoCells(finn, other);
  const upper = cells.filter((c) => c.half === 1).sort((a, b) => a.x - b.x || b.y - a.y);
  const rest = cells.filter((c) => c.half !== 1).sort((a, b) => a.x - b.x || b.y - a.y);
  // Each block stands for one or more contributions. The ones without a block of their own sit
  // inside their neighbour and show up again when the cubes are pressed together
  let f = 0;
  let o = 0;
  const show: number[] = [];
  const half: number[] = [];
  const places = cubes.map((c) => {
    const list = c.finn ? upper : rest;
    const n = c.finn ? finn : other;
    const i = c.finn ? f++ : o++;
    const at = Math.floor((i * list.length) / n);
    show.push(i === 0 || at !== Math.floor(((i - 1) * list.length) / n) ? 1 : 0);
    half.push(list[at].half);
    return { x: list[at].x, y: list[at].y, z: 0, a: 0 };
  });
  return { places, tilt: 0.34, yaw: 0, size: 0.9, level: 0.93, depth: 2.2, show, half };
}

/* ---------- Year: one stack per day, seen from above ---------- */

export const PITCH = 0.31;
const SLOTS = [4, 1, 7, 3, 5, 0, 8, 2, 6];

/** On a narrow screen the board turns further, which leaves room for larger days. */
export function yearLayout(cubes: Cube[], days: number, aspect: number): Layout {
  const places = cubes.map(({ day, k }) => {
    const slot = SLOTS[k % 9];
    return {
      x: Math.floor(day / 7) + ((slot % 3) - 1) * PITCH,
      y: -(day % 7) + (1 - Math.floor(slot / 3)) * PITCH,
      z: Math.floor(k / 9),
      a: 0,
    };
  });
  const weeks = Math.ceil(days / 7);
  const narrow = aspect < 2;
  const frame = [-0.6, weeks - 0.4].flatMap((x) => [0.6, narrow ? -9.2 : -8.2].map((y) => ({ x, y, z: 0, a: 0 })));
  return { places, tilt: narrow ? 0.8 : 0.86, yaw: narrow ? -0.5 : -0.3, size: 0.285, level: PITCH, frame };
}

/* ---------- FinnOS: the word stands on a plate made of everything else ---------- */

export function finnosLayout(cubes: Cube[]): Layout {
  const { finn, other } = counts(cubes);
  const { places } = bitmapWord("FinnOS", 1);
  const xs = places.map((p) => p.x);
  const ys = places.map((p) => p.y);
  const x0 = Math.min(...xs) - 0.5;
  const y0 = Math.min(...ys) - 0.5;
  const w = Math.max(...xs) + 0.5 - x0;
  const h = Math.max(...ys) + 0.5 - y0;

  // A rounded plate that uses up all other cubes. Try sizes and corners until the count fits
  const gap = Math.max(1, Math.sqrt(((w + 2.4) * (h + 2.4)) / other));
  const cells = (cols: number, rows: number, corner: number) => {
    const out: Place[] = [];
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < rows; r++) {
        const dx = Math.max(0, corner - 0.5 - Math.min(c, cols - 1 - c));
        const dy = Math.max(0, corner - 0.5 - Math.min(r, rows - 1 - r));
        if (Math.hypot(dx, dy) > corner) continue;
        out.push({ x: x0 + w / 2 + (c - (cols - 1) / 2) * gap, y: y0 + h / 2 + (r - (rows - 1) / 2) * gap, z: 0, a: 0 });
      }
    return out;
  };
  let plate: Place[] = [];
  let best = Infinity;
  for (let rows = Math.ceil((h + 1.6) / gap); rows < (h + 60) / gap; rows++)
    for (const corner of [2.5, 3.2, 4]) {
      const cols = Math.ceil((other + 3 * corner) / rows);
      if (cols * gap < w + 1.6) break;
      for (const n of [cols, cols - 1]) {
        const p = cells(n, rows, corner);
        if (p.length > other) continue;
        // Few leftovers, and the same margin on all sides
        const cost = (other - p.length) * 0.5 + Math.abs(n * gap - w - (rows * gap - h)) * 1.2;
        if (cost < best) [plate, best] = [p, cost];
      }
    }
  return {
    places: deal(cubes, stack(places.map((p) => ({ ...p, z: 1 })).sort(byX), finn), stack(plate.sort(byX), other).sort(byX)),
    tilt: 0.26,
    yaw: 0,
    size: 0.88,
    // Low layers: the blue word stays readable instead of throwing long shadows
    level: 0.42,
  };
}

/* ---------- Camera: an iris. Six blades around a blue lens ---------- */

export function cameraLayout(cubes: Cube[]): Layout {
  const { finn, other } = counts(cubes);
  const glass: Place[] = [{ x: 0, y: 0, z: 0, a: 0 }];
  let ring = 0;
  while (glass.length < finn) {
    ring++;
    const n = Math.min(Math.round(2 * P * ring), finn - glass.length);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * P + ring * 0.4;
      glass.push({ x: Math.cos(a) * ring, y: Math.sin(a) * ring, z: 0, a: a + P / 2 });
    }
  }
  for (const p of glass) p.z = 1.5 * (1 - (Math.hypot(p.x, p.y) / (ring + 1)) ** 2);

  const open = ring + 1.35;
  const turn = 0.2;
  const iris = (R: number) => {
    const out: { p: Place; dx: number; dy: number }[] = [];
    for (let k = 0; k < 6; k++) {
      const a = turn + (k * P) / 3;
      const next = a + P / 3;
      for (let v = open + 0.5; v < R; v++)
        for (let u = -Math.floor(R) + 0.5; u < R; u++) {
          const x = Math.cos(a) * v - Math.sin(a) * u;
          const y = Math.sin(a) * v + Math.cos(a) * u;
          if (Math.hypot(x, y) > R - 0.55 || x * Math.cos(next) + y * Math.sin(next) > open - 0.4) continue;
          // Every blade leans on the next one, so its inner edge sits higher
          out.push({ p: { x, y, z: 1.5 * (1 - (v - open) / (R - open)), a: a + P / 2 }, dx: -Math.cos(a) * open, dy: -Math.sin(a) * open });
        }
    }
    for (const r of [R + 0.55, R + 1.55]) {
      const n = Math.round(2 * P * r);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * 2 * P;
        out.push({ p: { x: Math.cos(a) * r, y: Math.sin(a) * r, z: 0.6, a: a + P / 2 }, dx: 0, dy: 0 });
      }
    }
    return out;
  };
  const R = solve((r) => iris(r).length, other, open + 1, 90);
  const blades = iris(R).sort((a, b) => byX(a.p, b.p));
  const others = stack(blades.map((b) => b.p), other);
  let o = 0;
  const travel = cubes.map((c) => {
    if (c.finn) return { x: 0, y: 0 };
    const b = blades[o++ % blades.length];
    return { x: b.dx, y: b.dy };
  });
  return { places: deal(cubes, glass.sort(byX), others), tilt: 0.5, yaw: 0, size: 0.88, level: 0.93, travel };
}

/* ---------- Paper: a front page with masthead, picture and columns ---------- */

export function paperLayout(cubes: Cube[]): Layout {
  const { finn, other } = counts(cubes);
  const title = "VOX ICARI";
  const head = bitmapWord(title, 1);
  const cols = Math.round(head.w);
  const others: Place[] = [...head.places];
  const row = (from: number, width: number, y: number) => {
    for (let i = 0; i < width && others.length < other; i++) others.push({ x: from + i + 0.5, y, z: 0, a: 0 });
  };

  row(0, cols, -2);
  const top = -4.4;
  const pw = Math.round(cols * 0.31);
  const ph = Math.ceil(finn / pw);
  const right = pw + 2;
  const rw = cols - right;
  row(right, rw, top);
  row(right, Math.round(rw * 0.6), top - 1);
  const cw = Math.floor((rw - 1.6) / 2);
  for (let y = top - 3.2; others.length < other; y -= 1.7) {
    if (y < top - ph - 0.4) row(0, pw, y);
    row(right, cw, y);
    row(cols - cw, cw, y);
  }

  // The picture is a small landscape
  const picture = Array.from({ length: finn }, (_, i) => {
    const c = i % pw;
    const r = Math.floor(i / pw);
    const hill = (cx: number, cy: number, s: number, h: number) => h * Math.exp(-((c / pw - cx) ** 2 + (r / ph - cy) ** 2) / s);
    // Flat along its edges, so it stays a clean rectangle
    const edge = Math.min(1, 1.6 * Math.sin((P * (c + 0.5)) / pw)) * Math.min(1, 1.6 * Math.sin((P * (r + 0.5)) / ph));
    return { x: c + 0.5, y: top - r, z: edge * (hill(0.34, 0.6, 0.05, 2.6) + hill(0.72, 0.66, 0.03, 1.7)), a: 0 };
  });
  return { places: deal(cubes, picture.sort(byX), others.sort(byX)), tilt: 0.24, yaw: 0, size: 0.88, level: 0.93 };
}
