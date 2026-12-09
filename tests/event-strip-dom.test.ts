// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { initEventLine } from "../src/scripts/event-strip";

function setup() {
  const days = Array.from({ length: 14 }, (_, i) => `<span data-day-index="${i}"><span data-num></span><span data-wd></span></span>`).join("");
  const card = (d: string) => `<li data-date="${d}" data-side="up" style="--start: 1"><p data-label></p></li>`;
  document.body.innerHTML = `<div data-event-line><p data-range></p>${days}<ol>${
    ["2026-12-08", "2026-12-11", "2026-12-13", "2026-12-30"].map(card).join("")}</ol></div>`;
  return document.querySelector<HTMLElement>("[data-event-line]")!;
}
const visible = (b: HTMLElement) => Array.from(b.querySelectorAll<HTMLElement>("[data-date]")).filter((c) => !c.hidden).map((c) => c.dataset.date);

describe("events metro line", () => {
  it("lays out the visitor's two weeks and hangs the coming events on it", () => {
    const b = setup();
    initEventLine(b, new Date("2026-12-09T10:00:00"));
    expect(b.querySelector("[data-range]")!.textContent).toBe("7 – 20 December");
    const days = b.querySelectorAll<HTMLElement>("[data-day-index]");
    expect(days[0].dataset.day).toBe("2026-12-07");
    expect(days[2].querySelector("[data-wd]")!.textContent).toBe("Today");
    expect(days[1].hasAttribute("data-past")).toBe(true);
    expect(visible(b)).toEqual(["2026-12-11", "2026-12-13"]); // the 8th has passed, the 30th is too far off
    expect(days[4].dataset.stem).toBe("up");
    expect(days[6].dataset.stem).toBe("down");
    expect(days[1].dataset.stem).toBeUndefined();
    const fri = b.querySelector<HTMLElement>('[data-date="2026-12-11"]')!;
    expect(fri.style.getPropertyValue("--start")).toBe("4");
    expect(fri.querySelector("[data-label]")!.textContent).toBe("Fri 11 Dec");
    expect(b.hasAttribute("data-empty")).toBe(false);
  });

  it("moves with the real date and says so when nothing is planned", () => {
    const b = setup();
    initEventLine(b, new Date("2026-12-21T10:00:00"));
    expect(b.querySelector<HTMLElement>("[data-day-index]")!.dataset.day).toBe("2026-12-21");
    expect(visible(b)).toEqual(["2026-12-30"]);
    const b2 = setup();
    initEventLine(b2, new Date("2027-01-20T10:00:00"));
    expect(visible(b2)).toEqual([]);
    expect(b2.hasAttribute("data-empty")).toBe(true);
  });
});
