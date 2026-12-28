import { HALF, LETTERS } from "../logoPaths";

/**
 * The wordmark as cube positions. The real logo is drawn flat and read back cell by cell, so the
 * cubes follow the letters of Allo and the two halves of the O. A cell that is more than half
 * covered gets a cube.
 */
export type LogoCell = { x: number; y: number; half: -1 | 0 | 1 };

/* The part of the 811 x 290 wordmark that has ink on it, and the middle of the O */
const LEFT = 20;
const RIGHT = 796;
const MIDDLE = 210.9;
/** How much further each half moves out than in the drawn logo, so the gap stays open in cubes */
const GAP = 50;
const S = 6;

const cache = new Map<number, LogoCell[]>();

function sample(cols: number): LogoCell[] {
  const done = cache.get(cols);
  if (done) return done;
  const cell = (RIGHT - LEFT) / cols;
  // A cell boundary runs exactly through the middle of the O, so both halves come out as mirror images
  const above = Math.ceil((MIDDLE - 90) / cell);
  const below = Math.ceil((330 - MIDDLE) / cell);
  const top = MIDDLE - above * cell;
  const rows = above + below;
  const canvas = document.createElement("canvas");
  canvas.width = cols * S;
  canvas.height = rows * S;
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  const k = S / cell;
  ctx.setTransform(k, 0, 0, k, -LEFT * k, -top * k);
  ctx.save();
  ctx.translate(124.1, MIDDLE);
  ctx.scale(0.14461, 0.14461);
  ctx.translate(-966, -966);
  const half = new Path2D(HALF);
  ctx.translate(0, -GAP);
  ctx.fill(half);
  ctx.translate(0, GAP);
  ctx.translate(0, GAP);
  const flip = new Path2D();
  flip.addPath(half, new DOMMatrix([1, 0, 0, -1, 0, 1932]));
  ctx.fill(flip);
  ctx.restore();
  for (const l of LETTERS) {
    ctx.save();
    ctx.translate(l.x, 320);
    ctx.scale(0.14648, -0.14648);
    ctx.fill(new Path2D(l.d));
    ctx.restore();
  }
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const out: LogoCell[] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      let n = 0;
      for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if (data[((y * S + j) * canvas.width + x * S + i) * 4 + 3] > 127) n++;
      if (n <= (S * S) / 2) continue;
      const inO = LEFT + (x + 0.5) * cell < 232;
      out.push({ x, y: rows - 1 - y, half: !inO ? 0 : y < above ? 1 : -1 });
    }
  cache.set(cols, out);
  return out;
}

/** The finest grid on which every cell can still get a cube of its own: blue ones and the rest. */
export function logoCells(finn: number, other: number): LogoCell[] {
  let best = sample(36);
  for (let cols = 37; cols <= 104; cols++) {
    const cells = sample(cols);
    const blue = cells.filter((c) => c.half === 1).length;
    if (blue <= finn && cells.length - blue <= other) best = cells;
  }
  return best;
}
