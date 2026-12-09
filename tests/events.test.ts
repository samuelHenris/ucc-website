import { describe, expect, it } from "vitest";
import { content } from "../src/content/site";
import { nextSunday, pickFeatured, upcomingEvents } from "../src/lib/events";

describe("upcomingEvents", () => {
  it("returns the next three events from a date, in order", () => {
    const names = upcomingEvents(content.events, new Date("2026-12-12T08:00:00"), 3).map((e) => e.name);
    expect(names).toEqual(["Ladies' Christmas Breakfast", "Combined Christmas Service", "Men's Breakfast"]);
  });

  it("returns nothing once every event has passed", () => {
    expect(upcomingEvents(content.events, new Date("2026-12-24T08:00:00"), 3)).toEqual([]);
  });
});

describe("nextSunday", () => {
  it("finds the coming Sunday from a weekday", () => {
    expect(nextSunday(new Date("2026-12-09T12:00:00")).toDateString()).toBe(new Date("2026-12-13T00:00:00").toDateString());
  });

  it("returns the same day when today is Sunday", () => {
    expect(nextSunday(new Date("2026-12-13T09:00:00")).toDateString()).toBe(new Date("2026-12-13T00:00:00").toDateString());
  });
});

describe("featured event", () => {
  const ev = (name: string, date: string, featured = false) =>
    ({ name, date, place: "UCC Offices", church: "both" as const, featured });

  it("features the first event marked featured and lists the next three others", () => {
    const list = [ev("A", "2026-12-12"), ev("B", "2026-12-13"), ev("C", "2026-12-20", true), ev("D", "2026-12-21"), ev("E", "2026-12-22")];
    const { featured, rest } = pickFeatured(list, 3);
    expect(featured?.name).toBe("C");
    expect(rest.map((e) => e.name)).toEqual(["A", "B", "D"]);
  });

  it("features the soonest event when none is marked", () => {
    const { featured, rest } = pickFeatured([ev("A", "2026-12-12"), ev("B", "2026-12-13")], 3);
    expect(featured?.name).toBe("A");
    expect(rest.map((e) => e.name)).toEqual(["B"]);
  });

  it("returns nothing to feature when there are no events", () => {
    expect(pickFeatured([], 3)).toEqual({ featured: undefined, rest: [] });
  });
});
