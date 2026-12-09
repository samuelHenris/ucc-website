import { describe, expect, it } from "vitest";
import { content } from "../src/content/site";
import { nextSunday, upcomingEvents } from "../src/lib/events";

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

