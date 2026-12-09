import { monthHeading, pickUpcoming, shortDay, toIso, weekdayIndex } from "../lib/event-strip";

const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * The events list. The page is built ahead of time, so which events to show is worked out
 * again here from the visitor's real "today": past ones drop off, the month heading follows
 * the list, and the photo is the next event's.
 */
export function initEventList(block: HTMLElement, now: Date = new Date()): void {
  const todayIso = toIso(now);
  const rows = Array.from(block.querySelectorAll<HTMLElement>("[data-date]"));
  const dates = rows.map((r) => r.dataset.date!);
  const shown = new Set(pickUpcoming(dates, todayIso));

  rows.forEach((r, i) => {
    const iso = dates[i];
    r.hidden = !shown.has(i);
    const wd = r.querySelector<HTMLElement>("[data-wd]");
    if (wd) wd.textContent = iso === todayIso ? "Today" : SHORT[weekdayIndex(iso)];
    const label = r.querySelector<HTMLElement>("[data-label]");
    if (label) label.textContent = iso === todayIso ? `Today, ${shortDay(iso)}` : shortDay(iso);
  });

  const month = block.querySelector<HTMLElement>("[data-month]");
  if (month) month.textContent = monthHeading(dates.filter((_, i) => shown.has(i)), todayIso);
  const first = [...shown][0];
  block.querySelectorAll<HTMLElement>("[data-photo]").forEach((p) => { p.hidden = Number(p.dataset.photo) !== first; });
  block.toggleAttribute("data-empty", shown.size === 0);
}
