import { describe, expect, it } from "vitest";
import { blankDraft, checkDraft } from "../src/admin/draft";
import { countdown, greeting, nextDay, readiness, verseOf } from "../src/admin/welcome";

describe("the welcome page", () => {
  it("greets by the clock in Finland", () => {
    expect(greeting(new Date("2026-12-22T06:00:00Z"))).toBe("Good morning"); // 8:00 in Finland
    expect(greeting(new Date("2026-12-22T10:00:00Z"))).toBe("Good afternoon"); // 12:00
    expect(greeting(new Date("2026-12-22T15:00:00Z"))).toBe("Good evening"); // 17:00
    expect(greeting(new Date("2026-12-21T22:30:00Z"))).toBe("Good evening"); // 00:30
  });
  it("counts the days to the next service", () => {
    expect(nextDay([], "2026-12-22")).toBe("2026-12-27");
    expect(nextDay(["2026-12-13", "2026-12-25"], "2026-12-22")).toBe("2026-12-25");
    expect(nextDay([], "2026-12-27")).toBe("2026-12-27");
    expect([countdown("2026-12-27", "2026-12-22"), countdown("2026-12-27", "2026-12-26"), countdown("2026-12-27", "2026-12-27")]).toEqual(["In 5 days", "Tomorrow", "Today"]);
  });
  it("keeps one verse all day and Christmas verses for Christmas", () => {
    expect(verseOf("2026-12-24")).toEqual(verseOf("2026-12-24"));
    expect(new Set(Array.from({ length: 5 }, (_, i) => verseOf(`2026-12-2${i}`)[1])).size).toBe(5);
    expect(verseOf("2027-07-01")[1]).not.toMatch(/Isaiah 9|Luke 2|John 1/);
  });
  it("ticks off what publishing asks for", () => {
    expect(readiness(undefined)).toMatchObject({ note: "Not started yet", button: "Start this service" });
    const d = blankDraft(), song = { kind: "song" as const, title: "Joy to the World", detail: "", words: "" };
    d.services.espoo!.sermonTitle = "Light"; d.services.espoo!.order = [song];
    expect(readiness({ draft: d, live: false, changed: false }).note).toBe("2 things left to add");
    d.services.helsinki!.order = [song];
    expect(readiness({ draft: d, live: false, changed: false }).note).toBe("One thing left to add");
    d.services.helsinki!.sermonTitle = "Light";
    expect(checkDraft("2026-12-27", d)).toEqual([]);
    expect(readiness({ draft: d, live: false, changed: false }).button).toBe("Look it over and publish");
    expect(readiness({ draft: d, live: true, changed: true }).note).toBe("You have changes to publish");
    const live = readiness({ draft: d, live: true, changed: false });
    expect(live.note).toMatch(/^All done/); expect(live.steps.every((s) => s.done)).toBe(true);
  });
  it("leaves out a church with no service that day", () => {
    const d = blankDraft(); d.services.helsinki!.off = true;
    expect(readiness({ draft: d, live: false, changed: false }).steps.map((s) => s.label)).toEqual(["Espoo: sermon title", "Espoo: order of worship", "On the site"]);
  });
});
