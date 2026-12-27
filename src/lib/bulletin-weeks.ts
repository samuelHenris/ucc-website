import type { Bulletin } from "../content/schema";

export interface Week { date: string; churches: Bulletin["church"][] }

/** Today in Finland, e.g. "2026-12-27". */
export const todayInFinland = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Helsinki", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** The day to look ahead from: at 18:00, when the day's services are over, it is already tomorrow. */
export const lookAhead = (now = new Date()) => todayInFinland(new Date(now.getTime() + 6 * 36e5));

/** The bulletin to show now: today's or the next one coming, otherwise the newest. */
export function currentDate(dates: string[], today: string): string | undefined {
  const sorted = [...dates].sort();
  return sorted.find((d) => d >= today) ?? sorted.at(-1);
}

/** Earlier bulletins to list, newest first: not the one being read, and none after the current one. */
export const pastWeeks = (weeks: Week[], reading: string, current: string) =>
  weeks.filter((w) => w.date !== reading && w.date <= current).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** The coming Sunday, today included. */
export const nextSunday = (today: string) => addDays(today, (7 - new Date(`${today}T12:00:00Z`).getUTCDay()) % 7);

/** The moment it is this time in Finland, summer or winter. */
export function finnishTime(date: string, time: string): number {
  const utc = Date.parse(`${date}T${time}:00Z`);
  const there = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Helsinki", dateStyle: "short", timeStyle: "short" }).format(utc);
  return utc - (Date.parse(`${there.replace(" ", "T")}:00Z`) - utc);
}
/** "Watch live" shows from a quarter of an hour before the service until two hours after it starts. */
export const liveWindow = (date: string, time: string) => { const at = finnishTime(date, time); return { from: at - 15 * 6e4, to: at + 120 * 6e4 }; };
export type ServiceState = "before" | "live" | "over";
export const serviceState = (w: { from: number; to: number }, now = Date.now()): ServiceState => (now < w.from ? "before" : now < w.to ? "live" : "over");
