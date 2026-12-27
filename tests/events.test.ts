import { describe, expect, it } from "vitest";
import { content } from "../src/content/site";
import { upcomingEvents } from "../src/lib/events";

describe("upcomingEvents", () => {
  it("returns the next three events from a date, in order", () => {
    const names = upcomingEvents(content.events, new Date("2026-12-12T08:00:00"), 3).map((e) => e.name);
    expect(names).toEqual(["Ladies' Christmas Breakfast", "Combined Christmas Service", "Men's Breakfast"]);
  });

  it("returns nothing once every event has passed", () => {
    expect(upcomingEvents(content.events, new Date("2026-12-26T08:00:00"), 3)).toEqual([]);
  });
});
