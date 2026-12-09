import { layoutLine, rangeLabel, stripDays, toIso } from "../lib/event-strip";

const SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * The two-week events line. The page is built ahead of time, so the 14 days are worked out
 * again here from the visitor's real "today": each day's number, which days have passed,
 * and where each event card hangs. Events that have passed or are further off are hidden.
 */
export function initEventLine(block: HTMLElement, now: Date = new Date()): void {
  const days = stripDays(now);
  const todayIso = toIso(now);
  const cards = Array.from(block.querySelectorAll<HTMLElement>("[data-date]"));
  const placed = new Map(layoutLine(days, todayIso, cards.map((c) => c.dataset.date!)).map((p) => [p.date, p]));
  const range = block.querySelector<HTMLElement>("[data-range]");
  if (range) range.textContent = rangeLabel(days);

  block.querySelectorAll<HTMLElement>("[data-day-index]").forEach((d, i) => {
    const iso = days[i];
    d.dataset.day = iso;
    d.querySelector("[data-num]")!.textContent = String(Number(iso.slice(8)));
    d.querySelector("[data-wd]")!.textContent = iso === todayIso ? "Today" : SHORT[i % 7];
    d.toggleAttribute("data-today", iso === todayIso);
    d.toggleAttribute("data-past", iso < todayIso);
    const p = [...placed.values()].find((x) => x.col === i);
    if (p) d.dataset.stem = p.side;
    else delete d.dataset.stem;
  });

  for (const c of cards) {
    const iso = c.dataset.date!;
    const p = placed.get(iso);
    c.hidden = !p;
    if (!p) continue;
    c.dataset.side = p.side;
    c.style.setProperty("--start", String(p.start + 1));
    const label = c.querySelector<HTMLElement>("[data-label]");
    const d = new Date(`${iso}T12:00:00`);
    const short = `${SHORT[(d.getDay() + 6) % 7]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
    if (label) label.textContent = iso === todayIso ? `Today · ${short}` : short;
  }
  block.toggleAttribute("data-empty", placed.size === 0);
}
