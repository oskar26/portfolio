/**
 * A 5 x 7 bitmap font for cubes. Every letter is a block of pixels on one integer grid, so the
 * word reads as pixel art while the cubes stay real 3D objects. Unit: 1 is the distance between
 * two cubes. The baseline is y = 0 and y points up.
 */
export type Place = { x: number; y: number; z: number; a: number };

const FONT: Record<string, string[]> = {
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  s: ["00000", "00000", "01111", "11000", "01110", "00011", "11110"],
  k: ["10000", "10000", "10010", "10100", "11000", "10100", "10010"],
  a: ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
  r: ["00000", "00000", "10110", "11001", "10000", "10000", "10000"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  i: ["00100", "00000", "00100", "00100", "00100", "00100", "00100"],
  n: ["00000", "00000", "10110", "11001", "10001", "10001", "10001"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

/** One word in pixel letters. `scale` makes every font pixel a scale x scale patch of cubes. */
export function bitmapWord(text: string, scale = 1) {
  const gap = scale;
  const rows: { x: number; y: number }[][] = Array.from({ length: 7 * scale }, () => []);
  let pen = 0;
  for (const letter of text) {
    const glyph = FONT[letter] ?? FONT[" "];
    const width = glyph[0].length;
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < width; col++)
        if (glyph[row][col] === "1")
          for (let dy = 0; dy < scale; dy++)
            for (let dx = 0; dx < scale; dx++)
              rows[(6 - row) * scale + dy].push({ x: pen + col * scale + dx, y: (6 - row) * scale + dy });
    pen += width * scale + gap;
  }
  // Cubes arrive row by row, alternating direction: a quiet weave rather than a jump
  const places: Place[] = [];
  rows.forEach((row, i) => {
    row.sort((a, b) => a.x - b.x);
    if (i % 2) row.reverse();
    for (const p of row) places.push({ x: p.x, y: p.y, z: 0, a: 0 });
  });
  return { places, w: pen - gap };
}

/** The upper half of the logo's O, as pixels on the same integer grid. Mirror it for the lower half. */
export function pixelRing(outer: number, thickness: number): Place[] {
  const inner = outer - thickness;
  const span = Math.ceil(outer);
  const out: Place[] = [];
  for (let y = span; y >= 0; y--)
    for (let x = -span; x <= span; x++) {
      const r = Math.hypot(x, y);
      if (r <= outer + 0.35 && r >= inner - 0.35) out.push({ x, y, z: 0, a: 0 });
    }
  return out;
}

/** Largest size whose cube count still fits into n. */
export function solve(count: (size: number) => number, n: number, low: number, high: number) {
  let top = low * 1.4;
  while (top < high && count(top) <= n) {
    low = top;
    top *= 1.4;
  }
  for (let i = 0; i < 11; i++) {
    const mid = (low + top) / 2;
    if (count(mid) > n) top = mid;
    else low = mid;
  }
  return low;
}
