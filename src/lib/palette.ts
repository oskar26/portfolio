/** Shared colours for contribution days: blue tones for FinnOS days, grey tones for the rest. */
export const EMPTY = "#E8EBF2";
export const BLUES = ["#B5C0FF", "#8E9EFF", "#4462FF", "#2A3ED6"];
export const GREYS = ["#D2D6DF", "#A2A8B7", "#6A7081", "#33374A"];

export const level = (n: number) => (n >= 20 ? 3 : n >= 10 ? 2 : n >= 4 ? 1 : 0);

export function dayColor(total: number, finn: number, finnOnly = false) {
  const value = finnOnly ? finn : total;
  if (!value) return EMPTY;
  return finn > 0 ? BLUES[level(value)] : GREYS[level(value)];
}
