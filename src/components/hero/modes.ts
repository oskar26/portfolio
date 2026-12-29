export const MODES = ["name", "year", "finnos", "camera", "paper"] as const;
export type Mode = (typeof MODES)[number];
export type Picked = { date: string; repo: string | null; x: number; y: number };
