import { monthHeading, pickUpcoming, shortDay, toIso, weekdayIndex } from "../lib/event-strip";

const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * The events list. The page is built ahead of time, so which events to show is worked out
 * again here from the visitor's real "today": past ones drop off, and the month heading follows
 * the list.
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
  block.toggleAttribute("data-empty", shown.size === 0);
}
