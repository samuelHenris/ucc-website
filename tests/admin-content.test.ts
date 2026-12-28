import { beforeEach, describe, expect, it } from "vitest";
import { applyCalendar, applyHome, calendarOf, calendarSchema, checkCalendar, checkHome, homeOf, homeSchema } from "../src/admin/content";
import { announcementsOf, applyAnnouncements, checkAnnouncements } from "../src/admin/announcements";
import { goodLink } from "../src/lib/links";
import { content } from "../src/content/site";
import { discardDoc, getDoc, publishDoc, publishedDocs, saveDoc, siteVersion } from "../src/server/docs";
import type { Db } from "../src/server/db";
import { pickWidth, uploadWidths } from "../src/lib/picture-widths";
import { testDb } from "./helpers/d1";

const NOW = new Date("2026-12-22T10:00:00Z");

describe("the Home page as the admin edits it", () => {
  it("changes nothing when nothing is edited", () => {
    expect(applyHome(content, homeOf(content))).toEqual(content);
    expect(applyCalendar(content, calendarOf(content))).toEqual(content);
  });
  it("puts each edit where the site shows it", () => {
    const h = homeOf(content);
    h.line = "New line"; h.mission = "We exist for Christ, community and creation."; h.churches.espoo.tagline = "By the metro"; h.ministries.items[1]!.when = "Fridays, 18:20";
    h.slides = [{ photo: "up-abc123", focus: "50% 20%" }];
    const c = applyHome(content, h);
    expect(c.site.subtitle).toBe("New line");
    expect(c.mission.value.statement).toContain("We exist");
    expect(c.churches.find((x) => x.slug === "espoo")!.tagline).toBe("By the metro");
    expect(c.churches.find((x) => x.slug === "helsinki")).toEqual(content.churches.find((x) => x.slug === "helsinki"));
    expect(c.ministries.items[1]).toMatchObject({ label: "Youth", when: "Fridays, 18:20", href: "/ministries/youth/" });
    expect(c.homeHeroImage).toBe("up-abc123");
    expect(c.homeHeroSlides).toBeUndefined();
    expect(content.site.subtitle).not.toBe("New line");
  });
  it("adds, moves and removes ministries, each with its own drawing and page", () => {
    const h = homeOf(content), items = h.ministries.items;
    items.splice(0, 1); items.unshift(items.pop()!);
    items.push({ label: "Coffee team", when: "", photo: "", icon: "cup", href: "" });
    const c = applyHome(content, homeSchema.parse(h)).ministries.items;
    expect(c.map((m) => m.label)).toEqual(["Prayer", "Youth", "Young Adults", "Women", "Men", "Music", "Life Groups", "Outreach & Missions", "Seniors", "Coffee team"]);
    expect(c[0]).toEqual({ label: "Prayer", icon: "prayer", href: "/ministries/prayer/" });
    expect(c.at(-1)).toEqual({ label: "Coffee team", icon: "cup" });
    items.length = 0;
    expect(checkHome(h).map((p) => p.field)).toEqual(["ministries"]);
    expect(homeSchema.safeParse({ ...h, ministries: { ...h.ministries, items: [{ label: "x", when: "", photo: "", icon: "cup", href: "javascript:alert(1)" }] } }).success).toBe(false);
  });
  it("reads a Home saved before ministries could be added", () => {
    const h = homeOf(content), old = { ...h, ministries: { ...h.ministries, items: h.ministries.items.map(({ label, when, photo }) => ({ label, when, photo })) } };
    expect(homeSchema.parse(old)).toEqual(h);
  });
  it("says what is missing in plain words", () => {
    const h = homeOf(content);
    expect(checkHome(h)).toEqual([]);
    h.mission = " "; h.slides = [];
    expect(checkHome(h).map((p) => p.field)).toEqual(["slides", "mission"]);
  });
  it("refuses a photo position that could carry other code", () => {
    const h = homeOf(content);
    h.slides[0]!.focus = "center; background:url(x)";
    expect(homeSchema.safeParse(h).success).toBe(false);
  });
});

describe("the calendar", () => {
  it("needs a name, a date and a place, and an end after the start", () => {
    const e = { name: "Picnic", date: "2027-06-05", start: "12:00", end: "11:00", place: "", church: "both" as const, ministry: "", id: "", image: "", text: "", about: "", notes: "", email: "", popup: false, links: [] };
    expect(checkCalendar({ events: [e] }).map((p) => p.field)).toEqual(["0.place", "0.end"]);
    expect(checkCalendar({ events: [{ ...e, place: "Park", end: "" }] })).toEqual([]);
    expect(checkCalendar({ events: [{ ...e, place: "Park", start: "", end: "13:00" }] }).map((p) => p.field)).toEqual(["0.start"]);
  });
  it("leaves an event without a date out of the preview", () => {
    const d = calendarOf(content), n = d.events.length;
    d.events.push({ name: "New", date: "", start: "", end: "", place: "", church: "both", ministry: "", id: "", image: "", text: "", about: "", notes: "", email: "", popup: false, links: [] });
    expect(applyCalendar(content, d).events).toHaveLength(n);
  });
  it("asks for a photo and a short text before an event can pop up, and for a real email address", () => {
    const e = { ...calendarOf(content).events[0]!, popup: true, image: "", text: "", email: "miriam" };
    expect(checkCalendar({ events: [e] }).map((p) => p.field)).toEqual(["0.text", "0.image", "0.email"]);
  });
  it("fills in a calendar saved before events had their own words", () => {
    const now = calendarOf(content);
    const old = { events: now.events.map(({ name, date, start, end, place, church, ministry }) => ({ name, start, end, church, ministry, ...(name.startsWith("Carols") ? { date: "2026-12-20", place: "UCC Helsinki" } : { date, place }) })) };
    expect(applyCalendar(content, calendarSchema.parse(old)).events).toEqual(content.events);
    // Words the church has removed stay removed.
    now.events.at(-1)!.text = "";
    expect(calendarSchema.parse(structuredClone(now))).toEqual(now);
  });
  it("an empty calendar is fine", () => expect(checkCalendar({ events: [] })).toEqual([]));
});

describe("announcements", () => {
  it("changes nothing when nothing is edited", () => {
    expect(applyAnnouncements(content, announcementsOf(content))).toEqual(content);
    expect(checkAnnouncements(announcementsOf(content))).toEqual([]);
  });
  it("only takes links to the site itself or to https addresses", () => {
    for (const ok of ["/about/", "/contact/#write", "https://ucc.churchcenter.com/x"]) expect(goodLink(ok), ok).toBe(true);
    for (const no of ["", "javascript:alert(1)", "//evil.example", "/\\evil.example", "http://x.fi", "www.x.fi"]) expect(goodLink(no), no).toBe(false);
    const d = announcementsOf(content);
    d.notices[0]!.links = [{ label: "Sign up", href: "javascript:alert(1)" }];
    expect(checkAnnouncements(d).map((p) => p.field)).toEqual(["notices.0.links.0.href"]);
    expect(applyAnnouncements(content, d).announcements.notices[0]!.links).toEqual([]);
  });
});

describe("saving and publishing", () => {
  let db: Db;
  beforeEach(() => { db = testDb(); });
  it("keeps drafts off the site, and tells ready-made pages to refresh on publish", async () => {
    const h = homeOf(content); h.line = "Draft line";
    expect(await saveDoc(db, "home", h, 0, NOW)).toEqual({ ok: true, version: 1 });
    expect((await publishedDocs(db)).home).toBeUndefined();
    const before = await siteVersion(db);
    expect(await publishDoc(db, "home", 1, NOW)).toEqual({ ok: true });
    expect((await publishedDocs(db)).home?.line).toBe("Draft line");
    expect(await siteVersion(db)).toBe(before + 1);
    expect((await getDoc(db, "home"))!.changed).toBe(false);
  });
  it("refuses incomplete work and work from an old window", async () => {
    const h = homeOf(content); h.mission = "";
    await saveDoc(db, "home", h, 0, NOW);
    expect(await publishDoc(db, "home", 1, NOW)).toMatchObject({ ok: false, reason: "problems" });
    expect(await saveDoc(db, "home", h, 0, NOW)).toEqual({ ok: false, reason: "conflict" });
  });
  it("can go back to what is on the site", async () => {
    const h = homeOf(content); h.line = "Live";
    await saveDoc(db, "home", h, 0, NOW); await publishDoc(db, "home", 1, NOW);
    await saveDoc(db, "home", { ...h, line: "Oops" }, 1, NOW);
    await discardDoc(db, "home", NOW);
    expect((await getDoc(db, "home"))!.draft).toMatchObject({ line: "Live" });
  });
});

describe("photo sizes", () => {
  it("picks the smallest size that is large enough", () => {
    expect(pickWidth([320, 900, 1600], 780)).toBe(900);
    expect(pickWidth([320, 900, 1600], 2400)).toBe(1600);
  });
  it("never enlarges an uploaded photo", () => {
    expect(uploadWidths(4000)).toEqual([320, 900, 1600, 2400]);
    expect(uploadWidths(1000)).toEqual([320, 900, 1000]);
    expect(uploadWidths(200)).toEqual([200]);
  });
});
