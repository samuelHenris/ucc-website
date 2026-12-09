import type { Event } from "../content/schema";

/** Local calendar date as YYYY-MM-DD (no time zone shift). */
export function toIso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const fromIso = (iso: string) => new Date(`${iso}T12:00:00`);

/** Monday = 0 … Sunday = 6. */
export const weekdayIndex = (iso: string) => (fromIso(iso).getDay() + 6) % 7;

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** `n` days from the Monday of the week holding `today`. */
export function stripDays(today: Date, n = 14): string[] {
  const start = fromIso(toIso(today));
  start.setDate(start.getDate() - weekdayIndex(toIso(today)));
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return toIso(d);
  });
}

/** The day to open on: the first day from today on that has an event, else today. */
export function pickDay(days: string[], today: string, eventDates: Set<string>): string {
  return days.find((d) => d >= today && eventDates.has(d)) ?? today;
}

const MONTH = new Intl.DateTimeFormat("en-GB", { month: "long" });

/** "7 – 20 December", or "28 December – 10 January" across a month end. */
export function rangeLabel(days: string[]): string {
  const a = fromIso(days[0]);
  const b = fromIso(days[days.length - 1]);
  return a.getMonth() === b.getMonth()
    ? `${a.getDate()} – ${b.getDate()} ${MONTH.format(b)}`
    : `${a.getDate()} ${MONTH.format(a)} – ${b.getDate()} ${MONTH.format(b)}`;
}

/** "Sunday 13 December". */
export function dayLabel(iso: string): string {
  const d = fromIso(iso);
  return `${WEEKDAYS[weekdayIndex(iso)]} ${d.getDate()} ${MONTH.format(d)}`;
}

export interface Weekly { name: string; when: string; place: string }

/**
 * What happens every week on each weekday (Monday = 0): the recurring gatherings, read
 * from their "Wednesdays, 18:00" wording, and on Sundays the given church services.
 */
export function weeklyByDay(
  recurring: { name: string; when: string; place: string }[],
  sundays: Weekly[],
): Weekly[][] {
  const days: Weekly[][] = WEEKDAYS.map(() => []);
  for (const r of recurring) {
    const i = WEEKDAYS.findIndex((w) => r.when.toLowerCase().startsWith(w.toLowerCase()));
    if (i >= 0) days[i].push({ name: r.name, when: r.when.replace(/^[^,]+,\s*/, ""), place: r.place });
  }
  days[6].push(...sundays);
  return days;
}

const icsText = (s: string) => s.replace(/\\/g, "\\\\").replace(/([,;])/g, "\\$1").replace(/\n/g, "\\n");
const icsDate = (iso: string) => iso.replace(/-/g, "");
const icsTime = (t: string) => `${t.replace(":", "")}00`;

/** A one-event calendar file (Finnish time), for an "Add to calendar" download. */
export function icsFor(e: Event, uid: string): string {
  const when = e.start
    ? [`DTSTART;TZID=Europe/Helsinki:${icsDate(e.date)}T${icsTime(e.start)}`,
       `DTEND;TZID=Europe/Helsinki:${icsDate(e.date)}T${icsTime(e.end ?? e.start)}`]
    : (() => {
        const next = fromIso(e.date);
        next.setDate(next.getDate() + 1);
        return [`DTSTART;VALUE=DATE:${icsDate(e.date)}`, `DTEND;VALUE=DATE:${icsDate(toIso(next))}`];
      })();
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//United Community Church//Events//EN", "BEGIN:VEVENT",
    `UID:${uid}`, `DTSTAMP:${icsDate(e.date)}T000000Z`, ...when,
    `SUMMARY:${icsText(e.name)}`, `LOCATION:${icsText(e.place)}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}
