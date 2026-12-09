import { describe, expect, it } from "vitest";
import { content } from "../src/content/site";
import { dayLabel, icsFor, layoutLine, rangeLabel, stripDays, toIso, weekdayIndex, weeklyByDay } from "../src/lib/event-strip";

describe("two-week strip", () => {
  it("starts on the Monday of this week and runs 14 days", () => {
    const days = stripDays(new Date("2026-12-09T15:00:00")); // a Wednesday
    expect(days).toHaveLength(14);
    expect(days[0]).toBe("2026-12-07");
    expect(days[13]).toBe("2026-12-20");
    expect(weekdayIndex(days[0])).toBe(0);
  });

  it("starts on the same day when today is Monday, and the previous Monday on Sunday", () => {
    expect(stripDays(new Date("2026-12-07T09:00:00"))[0]).toBe("2026-12-07");
    expect(stripDays(new Date("2026-12-13T09:00:00"))[0]).toBe("2026-12-07");
  });

  it("crosses into the new year", () => {
    const days = stripDays(new Date("2026-12-30T09:00:00"));
    expect(days[0]).toBe("2026-12-28");
    expect(days[13]).toBe("2027-01-10");
    expect(rangeLabel(days)).toBe("28 December – 10 January");
  });

  it("labels a range inside one month", () => {
    expect(rangeLabel(stripDays(new Date("2026-12-09T09:00:00")))).toBe("7 – 20 December");
  });

  it("hangs event cards above and below the line in turn, never overlapping", () => {
    const days = stripDays(new Date("2026-12-09T09:00:00"));
    const dates = ["2026-12-09", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-19", "2026-12-20", "2026-12-23"];
    const placed = layoutLine(days, "2026-12-09", dates);
    expect(placed.map((p) => p.date)).toEqual(dates.slice(0, 6)); // the 23rd is past the two weeks
    expect(placed.map((p) => p.side)).toEqual(["up", "down", "up", "down", "up", "down"]);
    for (const side of ["up", "down"]) {
      const s = placed.filter((p) => p.side === side);
      s.slice(1).forEach((p, i) => expect(p.start, p.date).toBeGreaterThan(s[i].start + 2));
    }
    for (const p of placed) {
      expect(p.col).toBeGreaterThanOrEqual(p.start);
      expect(p.col).toBeLessThanOrEqual(p.start + 2);
      expect(p.start + 2).toBeLessThanOrEqual(13);
    }
  });

  it("leaves out days that have passed", () => {
    const days = stripDays(new Date("2026-12-12T09:00:00"));
    expect(layoutLine(days, "2026-12-12", ["2026-12-09", "2026-12-11", "2026-12-12"]).map((p) => p.date)).toEqual(["2026-12-12"]);
  });

  it("names a day in full", () => {
    expect(dayLabel("2026-12-13")).toBe("Sunday 13 December");
  });

  it("uses the local date, not UTC", () => {
    expect(toIso(new Date(2026, 11, 31, 23, 30))).toBe("2026-12-31");
  });
});

describe("weekly gatherings", () => {
  it("places each recurring gathering on its weekday and Sunday services on Sunday", () => {
    const days = weeklyByDay(content.recurring, [{ name: "UCC Espoo Sunday service", when: "10:30", place: "Espoo Christian School" }]);
    expect(days[2].map((w) => w.name)).toEqual(["Young Adults", "Mother & Child Club"]);
    expect(days[2][0].when).toBe("18:00");
    expect(days[4].map((w) => w.name)).toEqual(["Friday Night Youth"]);
    expect(days[6].map((w) => w.name)).toEqual(["UCC Espoo Sunday service"]);
    expect(days[0]).toEqual([]);
  });
});

describe("add to calendar", () => {
  it("writes a timed event in Finnish time", () => {
    const ics = icsFor({ name: "Men's Breakfast", date: "2026-12-19", start: "09:00", end: "11:00", place: "UCC Offices", church: "both" }, "x@ucc");
    expect(ics).toContain("DTSTART;TZID=Europe/Helsinki:20261219T090000");
    expect(ics).toContain("DTEND;TZID=Europe/Helsinki:20261219T110000");
    expect(ics).toContain("SUMMARY:Men's Breakfast");
    expect(ics.split("\r\n")[0]).toBe("BEGIN:VCALENDAR");
  });

  it("writes an all-day event when there is no start time, and escapes commas", () => {
    const ics = icsFor({ name: "Service, combined", date: "2026-12-31", place: "UCC Matinkylä", church: "both" }, "y@ucc");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261231");
    expect(ics).toContain("DTEND;VALUE=DATE:20270101");
    expect(ics).toContain("SUMMARY:Service\\, combined");
  });
});
