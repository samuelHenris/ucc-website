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
