import { describe, expect, it } from "vitest";
import type { Event } from "../src/content/schema";
import { content } from "../src/content/site";
import { eventKey, findEvent, listedOn, popupOn, slugOf, whereIs } from "../src/lib/event-pages";

const ev = (o: Partial<Event>): Event => ({ name: "Picnic", date: "2027-06-05", place: "Park, Espoo", church: "both", ...o });

describe("an event's own address", () => {
  it("still opens after the name and date change", () => {
    const before = eventKey([], ev({ id: "ab12c" }));
    const events = [ev({ id: "ab12c", name: "Summer picnic", date: "2027-06-12" })];
    expect(before).toBe("picnic-ab12c");
    expect(findEvent(events, before)).toBe(events[0]);
  });
  it("tells two events with the same name apart", () => {
    const events = [ev({}), ev({ date: "2027-07-05" })];
    const keys = events.map((e) => eventKey(events, e));
    expect(new Set(keys).size).toBe(2);
    keys.forEach((k, i) => expect(findEvent(events, k)).toBe(events[i]));
  });
  it("copes with Finnish letters, and does not find what is not there", () => {
    expect(slugOf("Äitienpäivä & kahvit")).toBe("aitienpaiva-kahvit");
    expect(findEvent([ev({ id: "ab12c" })], "picnic")).toBeUndefined();
  });
});

describe("the pop-up", () => {
  const events = [ev({ name: "Later", date: "2027-06-20", popup: true }), ev({ name: "Soon", popup: true }), ev({ name: "Sooner, but off", date: "2027-06-01" })];
  it("shows the soonest event with the switch on, and the next one when its day has passed", () => {
    expect(popupOn(events, "2027-05-30")?.name).toBe("Soon");
    expect(popupOn(events, "2027-06-05")?.name).toBe("Soon");
    expect(popupOn(events, "2027-06-06")?.name).toBe("Later");
    expect(popupOn(events, "2027-06-21")).toBeUndefined();
  });
});

describe("Announcements", () => {
  const c = { ...content, events: [ev({ name: "Far", date: "2027-12-01" }), ev({ name: "Far, with a pop-up", date: "2027-12-02", popup: true }), ev({}), ev({ name: "Past", date: "2027-05-01" })] };
  it("lists coming events first, then the standing notices", () => {
    const l = listedOn(c, "2027-06-01", 56);
    expect(l.slice(0, 2).map((x) => x.title)).toEqual(["Picnic", "Far, with a pop-up"]);
    expect(l[0]).toMatchObject({ when: "Saturday 5 June", page: "/events/picnic/" });
    expect(l.slice(2).map((x) => x.title)).toEqual(content.announcements.notices.map((n) => n.title));
  });
  it("drops a notice after its last day", () => {
    const n = { title: "Sign up", text: "x", when: "Now", church: "both" as const, links: [], until: "2027-06-01" };
    const d = { ...c, announcements: { ...c.announcements, notices: [n] } };
    expect(listedOn(d, "2027-06-01", 7).some((x) => x.title === "Sign up")).toBe(true);
    expect(listedOn(d, "2027-06-02", 7).some((x) => x.title === "Sign up")).toBe(false);
  });
});

it("knows the church's own buildings on the map", () => {
  expect(whereIs(content, ev({ place: "Annankatu 7 (3rd floor), Helsinki" })).still).toBe("helsinki");
  expect(whereIs(content, ev({ place: "UCC Matinkylä" })).still).toBe("espoo");
  expect(whereIs(content, ev({ place: "UCC Offices" }))).toEqual({});
  expect(whereIs(content, ev({ place: "Kauniainen Methodist Church" }))).toEqual({ query: "Kauniainen Methodist Church" });
});
