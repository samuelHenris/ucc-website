import { dayLabel, pickDay, rangeLabel, stripDays, toIso, weekdayIndex } from "../lib/event-strip";

const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/**
 * Two-week events strip. The page is built ahead of time, so the 14 days are worked out
 * again here from the visitor's real "today"; clicking a day shows that day's events, or
 * what happens every week on that weekday when nothing special is planned.
 */
export function initEventStrip(block: HTMLElement, now: Date = new Date()): void {
  const days = stripDays(now);
  const todayIso = toIso(now);
  const buttons = Array.from(block.querySelectorAll<HTMLButtonElement>("[data-day-index]"));
  const panels = Array.from(block.querySelectorAll<HTMLElement>("[data-panel], [data-weekly]"));
  const eventDates = new Set(Array.from(block.querySelectorAll<HTMLElement>("[data-panel]")).map((p) => p.dataset.panel!));
  const range = block.querySelector<HTMLElement>("[data-range]");
  if (range) range.textContent = rangeLabel(days);

  buttons.forEach((b, i) => {
    const iso = days[i];
    b.dataset.day = iso;
    b.querySelector("[data-wd]")!.textContent = SHORT[i % 7];
    b.querySelector("[data-num]")!.textContent = String(Number(iso.slice(8)));
    b.classList.toggle("has-event", eventDates.has(iso));
    b.toggleAttribute("data-today", iso === todayIso);
    b.toggleAttribute("data-past", iso < todayIso);
    b.setAttribute("aria-label", `${dayLabel(iso)}${eventDates.has(iso) ? ", events" : ""}`);
    b.onclick = () => select(iso);
  });

  function select(iso: string) {
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.day === iso)));
    const shown = panels.find((p) => p.dataset.panel === iso) ?? panels.find((p) => p.dataset.weekly === String(weekdayIndex(iso)));
    panels.forEach((p) => { p.hidden = p !== shown; });
    const label = shown?.querySelector<HTMLElement>("[data-label]");
    if (label) label.textContent = `${dayLabel(iso)}${iso === todayIso ? " · Today" : ""}`;
  }

  select(pickDay(days, todayIso, eventDates));
}

