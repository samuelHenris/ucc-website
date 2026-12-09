// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { initEventStrip } from "../src/scripts/event-strip";

function setup() {
  const days = Array.from({ length: 14 }, (_, i) =>
    `<button data-day-index="${i}" aria-pressed="false"><span data-wd></span><span data-num></span></button>`).join("");
  const weekly = Array.from({ length: 7 }, (_, i) => `<div data-weekly="${i}"><p data-label></p></div>`).join("");
  document.body.innerHTML = `<div data-event-strip><p data-range></p>${days}
    <div data-panel="2026-12-11"><p data-label></p>Youth</div>
    <div data-panel="2026-12-13"><p data-label></p>Service</div>${weekly}</div>`;
  return document.querySelector<HTMLElement>("[data-event-strip]")!;
}
const shown = (b: HTMLElement) => Array.from(b.querySelectorAll<HTMLElement>("[data-panel],[data-weekly]")).filter((p) => !p.hidden);

describe("events day strip", () => {
  it("lays out the visitor's two weeks and opens on the next day with an event", () => {
    const b = setup();
    initEventStrip(b, new Date("2026-12-09T10:00:00"));
    expect(b.querySelector("[data-range]")!.textContent).toBe("7 – 20 December");
    const btns = b.querySelectorAll<HTMLButtonElement>("[data-day-index]");
    expect(btns[0].dataset.day).toBe("2026-12-07");
    expect(btns[0].querySelector("[data-wd]")!.textContent).toBe("Mon");
    expect(btns[2].hasAttribute("data-today")).toBe(true);
    expect(btns[1].hasAttribute("data-past")).toBe(true);
    expect(btns[2].hasAttribute("data-past")).toBe(false);
    expect(btns[4].classList.contains("has-event")).toBe(true);
    expect(btns[4].getAttribute("aria-pressed")).toBe("true");
    expect(shown(b).map((p) => p.dataset.panel)).toEqual(["2026-12-11"]);
  });

  it("shows that day's events on click, or the weekly gatherings on a quiet day", () => {
    const b = setup();
    initEventStrip(b, new Date("2026-12-09T10:00:00"));
    const btns = b.querySelectorAll<HTMLButtonElement>("[data-day-index]");
    btns[6].click();
    expect(shown(b).map((p) => p.dataset.panel)).toEqual(["2026-12-13"]);
    btns[2].click();
    const quiet = shown(b);
    expect(quiet.map((p) => p.dataset.weekly)).toEqual(["2"]);
    expect(quiet[0].querySelector("[data-label]")!.textContent).toBe("Wednesday 9 December · Today");
    expect(btns[2].getAttribute("aria-pressed")).toBe("true");
    expect(btns[6].getAttribute("aria-pressed")).toBe("false");
  });

  it("moves with the real date: a week later the strip starts on the next Monday", () => {
    const b = setup();
    initEventStrip(b, new Date("2026-12-16T10:00:00"));
    const btns = b.querySelectorAll<HTMLButtonElement>("[data-day-index]");
    expect(btns[0].dataset.day).toBe("2026-12-14");
    expect(btns[0].querySelector("[data-num]")!.textContent).toBe("14");
  });
});
