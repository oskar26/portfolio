const utc = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" });
const weekday = utc({ weekday: "short", day: "numeric", month: "short" });
const long = utc({ day: "numeric", month: "long" });
const longYear = utc({ day: "numeric", month: "long", year: "numeric" });
const short = utc({ day: "numeric", month: "short", year: "numeric" });
const at = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`);

/** Thu 10 Dec */
export const formatDay = (iso: string) => weekday.format(at(iso)).replace(",", "").replace("Sept", "Sep");
/** 9 December, with the year once that is no longer this year */
export const formatSince = (iso: string) => (at(iso).getUTCFullYear() === new Date().getFullYear() ? long : longYear).format(at(iso));
/** 9 Dec 2026 */
export const formatDate = (iso: string) => short.format(at(iso)).replace("Sept", "Sep");

export const num = (n: number) => n.toLocaleString("en-US");

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** 3 hours ago, yesterday, 2 months ago */
export function ago(iso: string) {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  if (minutes > -2) return "just now";
  if (minutes > -60) return relative.format(minutes, "minute");
  if (minutes > -60 * 24) return relative.format(Math.round(minutes / 60), "hour");
  const days = Math.round(minutes / 1440);
  if (days > -30) return relative.format(days, "day");
  return days > -365 ? relative.format(Math.round(days / 30.4), "month") : relative.format(Math.round(days / 365), "year");
}
