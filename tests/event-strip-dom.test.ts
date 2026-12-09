// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { initEventList } from "../src/scripts/event-strip";

const DATES = ["2026-12-08", "2026-12-11", "2026-12-13", "2026-12-30"];
function setup() {
  const rows = DATES.map((d) => `<li data-date="${d}"><span data-wd></span><p data-label></p></li>`).join("");
  const photos = DATES.map((_, i) => `<img data-photo="${i}">`).join("");
  document.body.innerHTML = `<div data-event-list><p data-month></p>${photos}<ol>${rows}</ol></div>`;
  return document.querySelector<HTMLElement>("[data-event-list]")!;
}
const visible = (b: HTMLElement) => Array.from(b.querySelectorAll<HTMLElement>("[data-date]")).filter((r) => !r.hidden).map((r) => r.dataset.date);
const photo = (b: HTMLElement) => Array.from(b.querySelectorAll<HTMLElement>("[data-photo]")).filter((p) => !p.hidden).map((p) => p.dataset.photo);

describe("events list", () => {
  it("shows the coming events from the visitor's date, with the next one's photo", () => {
    const b = setup();
    initEventList(b, new Date("2026-12-11T10:00:00"));
    expect(visible(b)).toEqual(["2026-12-11", "2026-12-13", "2026-12-30"]);
    expect(b.querySelector("[data-month]")!.textContent).toBe("December");
    expect(photo(b)).toEqual(["1"]);
    const rows = b.querySelectorAll<HTMLElement>("[data-date]");
    expect(rows[1].querySelector("[data-wd]")!.textContent).toBe("Today");
    expect(rows[2].querySelector("[data-wd]")!.textContent).toBe("Sun");
    expect(rows[2].querySelector("[data-label]")!.textContent).toBe("Sun 13 Dec");
    expect(b.hasAttribute("data-empty")).toBe(false);
  });

  it("says so when nothing is planned", () => {
    const b = setup();
    initEventList(b, new Date("2027-02-01T10:00:00"));
    expect(visible(b)).toEqual([]);
    expect(b.querySelector("[data-month]")!.textContent).toBe("February");
    expect(b.hasAttribute("data-empty")).toBe(true);
  });
});
