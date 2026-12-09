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

/**
 * Which events to list, given each one's date in date order: those from `today` on and
 * within `days` days, at most `max`. Returns their positions in the list.
 */
export function pickUpcoming(dates: string[], today: string, days = 28, max = 6): number[] {
  const end = fromIso(today);
  end.setDate(end.getDate() + days);
  const last = toIso(end);
  return dates.flatMap((d, i) => (d >= today && d < last ? [i] : [])).slice(0, max);
}

const MONTH_ONLY = new Intl.DateTimeFormat("en-GB", { month: "long" });

/** The big heading: "December", or "December & January" when the list crosses a month. */
export function monthHeading(dates: string[], today: string): string {
  const months = [...new Set((dates.length ? dates : [today]).map((d) => MONTH_ONLY.format(fromIso(d))))];
  return months.slice(0, 2).join(" & ");
}

/** "Sun 13 Dec". */
export function shortDay(iso: string): string {
  const d = fromIso(iso);
  return `${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][weekdayIndex(iso)]} ${d.getDate()} ${MONTH_ONLY.format(d).slice(0, 3)}`;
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
