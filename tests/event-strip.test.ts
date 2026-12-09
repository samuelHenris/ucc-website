import { describe, expect, it } from "vitest";
import { content } from "../src/content/site";
import { icsFor, monthHeading, pickUpcoming, shortDay, toIso, weekdayIndex, weeklyByDay } from "../src/lib/event-strip";

describe("upcoming list", () => {
  it("lists events from today for four weeks, six at most", () => {
    const dates = ["2026-12-08", "2026-12-09", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-19", "2026-12-20", "2026-12-23", "2027-01-20"];
    expect(pickUpcoming(dates, "2026-12-09")).toEqual([1, 2, 3, 4, 5, 6]);
    expect(pickUpcoming(dates, "2026-12-21")).toEqual([7]);
    expect(pickUpcoming(dates, "2027-02-01")).toEqual([]);
  });

  it("heads the list with its month, or two months across a month end", () => {
    expect(monthHeading(["2026-12-11", "2026-12-20"], "2026-12-09")).toBe("December");
    expect(monthHeading(["2026-12-30", "2027-01-04"], "2026-12-28")).toBe("December & January");
    expect(monthHeading([], "2027-02-03")).toBe("February");
  });

  it("writes short dates in full words", () => {
    expect(shortDay("2026-12-13")).toBe("Sun 13 Dec");
  });

  it("numbers weekdays from Monday", () => {
    expect(weekdayIndex("2026-12-07")).toBe(0);
    expect(weekdayIndex("2026-12-13")).toBe(6);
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
