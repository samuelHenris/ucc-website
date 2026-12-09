import type { Event } from "../content/schema";

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/** Events on or after `today` (by calendar day), soonest first, at most `n`. */
export function upcomingEvents(events: Event[], today: Date, n: number): Event[] {
  const from = startOfDay(today).getTime();
  return events
    .filter((e) => new Date(`${e.date}T00:00:00`).getTime() >= from)
    .sort((a, b) => (a.date + (a.start ?? "")).localeCompare(b.date + (b.start ?? "")))
    .slice(0, n);
}

/** The coming Sunday at midnight; today if today is Sunday. */
export function nextSunday(today: Date): Date {
  const d = startOfDay(today);
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  return d;
}

/** The event to feature (first marked `featured`, else the soonest) and up to `n` others in date order. */
export function pickFeatured(events: Event[], n: number): { featured: Event | undefined; rest: Event[] } {
  const featured = events.find((e) => e.featured) ?? events[0];
  return { featured, rest: events.filter((e) => e !== featured).slice(0, n) };
}
