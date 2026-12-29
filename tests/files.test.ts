import { beforeEach, describe, expect, it } from "vitest";
import { announcementsOf, applyAnnouncements } from "../src/admin/announcements";
import { applyCalendar, calendarOf, calendarSchema, checkCalendar } from "../src/admin/content";
import { content } from "../src/content/site";
import { listedOn } from "../src/lib/event-pages";
import { fileIdOf, goodLink, linkNote, pagePictures, sizeText, tidyLink, unfolds } from "../src/lib/links";
import type { Db } from "../src/server/db";
import { getDoc, publishDoc, publishedDocs, saveDoc, siteVersion } from "../src/server/docs";
import { addFile, cleanUpFiles, deleteFile, isPdf, listFiles } from "../src/server/files";
import { testDb } from "./helpers/d1";

const ID = "pdf-abcdefabcdef", HREF = `/media/${ID}/where-to-park/`;
const pdf = { label: "Where to park", href: HREF, size: 240_000 };
const NOW = new Date("2027-01-04T10:00:00Z"), TODAY = "2027-01-04";
const withPdf = (date: string) => { const d = calendarOf(content); d.events = [{ ...d.events[0]!, date, links: [pdf] }]; return d; };

describe("links and files", () => {
  it("says what is behind a link", () => {
    expect(linkNote(pdf)).toBe("PDF");
    expect([240_000, 2_400_000, 10_000_000].map(sizeText)).toEqual(["240 KB", "2.4 MB", "10 MB"]);
    expect(linkNote({ label: "x", href: "https://open.spotify.com/playlist/37i9" })).toBe("Spotify");
    expect(linkNote({ label: "x", href: "https://notspotify.com/a" })).toBe("notspotify.com");
    expect(linkNote({ label: "x", href: "/about/" })).toBe("");
  });
  it("understands what people paste", () => {
    expect(tidyLink("https://https://open.spotify.com/playlist/1")).toBe("https://open.spotify.com/playlist/1");
    expect(tidyLink(" spotify:playlist:37i9dQ ")).toBe("https://open.spotify.com/playlist/37i9dQ");
    expect(tidyLink("www.ucclife.fi/x")).toBe("https://www.ucclife.fi/x");
    for (const s of ["/about/", "https://x.fi/a", "javascript:alert(1)", "https://", ""]) expect(tidyLink(s)).toBe(s);
    expect(goodLink(tidyLink("javascript:alert(1)"))).toBe(false);
  });
  it("knows a PDF from any other link", () => {
    expect(fileIdOf(HREF)).toBe(ID);
    for (const no of ["/media/up-abcdefabcdef/320/", "/media/pdf-abc/x/", `https://evil.example${HREF}`]) expect(fileIdOf(no)).toBeUndefined();
    expect(isPdf(new TextEncoder().encode("%PDF-1.7\n"))).toBe(true);
    expect(isPdf(new TextEncoder().encode("<html>"))).toBe(false);
  });
  it("shows them on the event and in Announcements", () => {
    const c = applyCalendar(content, calendarSchema.parse(withPdf("2027-01-10")));
    expect(c.events[0]!.links).toEqual([pdf]);
    expect(listedOn(c, TODAY, 56)[0]!.links).toEqual([pdf]);
    const a = announcementsOf(content);
    a.notices[0]!.links = [pdf];
    expect(applyAnnouncements(content, a).announcements.notices[0]!.links).toEqual([pdf]);
  });
  it("unfolds a PDF whose pages have pictures, and nothing else", () => {
    const both = { ...pdf, pages: [[1400, 1980], [1400, 990]] as [number, number][] };
    expect(pagePictures(both)).toEqual([{ src: `/media/${ID}/_1/`, width: 1400, height: 1980 }, { src: `/media/${ID}/_2/`, width: 1400, height: 990 }]);
    expect(unfolds(pdf)).toBe(false);
    expect(unfolds({ label: "x", href: "https://x.fi/a", pages: [[1, 1]] })).toBe(false);
    const d = withPdf("2027-01-10");
    d.events[0]!.links = [both];
    expect(applyCalendar(content, calendarSchema.parse(d)).events[0]!.links).toEqual([both]);
  });
  it("needs a name and a real address, and reads calendars from before", () => {
    const d = withPdf("2027-01-10");
    d.events[0]!.links = [{ label: "", href: "javascript:alert(1)" }];
    expect(checkCalendar(d).map((p) => p.field)).toEqual(["0.links.0.label", "0.links.0.href"]);
    const { links: _, ...old } = d.events[0]!;
    expect(calendarSchema.parse({ events: [old] }).events[0]!.links).toEqual([]);
  });
});

describe("the nightly clean-up", () => {
  let db: Db, gone: string[];
  const store = { delete: async (k: string) => { gone.push(k); } };
  beforeEach(async () => { db = testDb(); gone = []; await addFile(db, { id: ID, name: "Where to park", size: 240_000, pages: 2 }, TODAY); });

  it("deletes a PDF seven days after its event, not before", async () => {
    await saveDoc(db, "calendar", withPdf("2027-01-10"), 0, NOW);
    for (const day of ["2027-01-05", "2027-01-10", "2027-01-11", "2027-01-16"]) expect(await cleanUpFiles(db, store, day), day).toEqual([]);
    expect(await cleanUpFiles(db, store, "2027-01-17")).toEqual([ID]);
    expect(gone).toEqual([`${ID}.pdf`, `${ID}/1.jpg`, `${ID}/2.jpg`]);
    expect(await listFiles(db)).toEqual([]);
  });
  it("counts from the event even when nights were missed", async () => {
    await saveDoc(db, "calendar", withPdf("2027-02-10"), 0, NOW);
    expect(await cleanUpFiles(db, store, "2027-02-12")).toEqual([]);
    expect(await cleanUpFiles(db, store, "2027-02-17")).toEqual([ID]);
  });
  it("keeps it while anything still needs it", async () => {
    await saveDoc(db, "calendar", withPdf("2027-01-10"), 0, NOW);
    const a = announcementsOf(content);
    a.notices[0]!.links = [pdf];
    await saveDoc(db, "announcements", a, 0, NOW);
    expect(await cleanUpFiles(db, store, "2027-03-01")).toEqual([]);
    a.notices[0]!.until = "2027-03-05";
    await saveDoc(db, "announcements", a, 1, NOW);
    expect(await cleanUpFiles(db, store, "2027-03-11")).toEqual([]);
    expect(await cleanUpFiles(db, store, "2027-03-12")).toEqual([ID]);
  });
  it("keeps what visitors still see when only the draft has lost it", async () => {
    await saveDoc(db, "calendar", withPdf("2027-06-10"), 0, NOW);
    expect(await publishDoc(db, "calendar", 1, NOW)).toEqual({ ok: true });
    await saveDoc(db, "calendar", { events: [] }, 1, NOW);
    expect(await cleanUpFiles(db, store, "2027-02-01")).toEqual([]);
  });
  it("deletes a PDF that was taken off, a week later", async () => {
    expect(await cleanUpFiles(db, store, "2027-01-10")).toEqual([]);
    expect(await cleanUpFiles(db, store, "2027-01-11")).toEqual([ID]);
  });
  it("deletes nothing when the content cannot be read", async () => {
    await saveDoc(db, "calendar", withPdf("2027-01-10"), 0, NOW);
    await db.prepare("UPDATE content SET draft = 'broken'").run();
    await expect(cleanUpFiles(db, store, "2028-01-01")).rejects.toThrow();
    expect(gone).toEqual([]);
  });
  it("won’t publish a coming event whose PDF is already deleted", async () => {
    await db.prepare("DELETE FROM files").run();
    await saveDoc(db, "calendar", withPdf("2027-01-10"), 0, NOW);
    expect(await publishDoc(db, "calendar", 1, NOW)).toMatchObject({ ok: false, reason: "problems", problems: [{ field: "0.links.0.href" }] });
    await saveDoc(db, "calendar", withPdf("2026-12-10"), 1, NOW);
    expect(await publishDoc(db, "calendar", 2, NOW)).toEqual({ ok: true });
    expect((await getDoc(db, "calendar"))!.live).toBe(true);
  });
});

describe("deleting a PDF now", () => {
  let db: Db, gone: string[];
  const store = { delete: async (k: string) => { gone.push(k); } };
  beforeEach(async () => {
    db = testDb(); gone = [];
    await addFile(db, { id: ID, name: "Where to park", size: 240_000, pages: 2 }, TODAY);
    const d = withPdf("2027-06-10");
    d.events[0]!.links.push({ label: "Map", href: "https://x.fi/map" });
    await saveDoc(db, "calendar", d, 0, NOW);
    await publishDoc(db, "calendar", 1, NOW);
  });

  it("erases the file and takes only its link off the site, at once", async () => {
    const before = await siteVersion(db);
    expect(await deleteFile(db, store, ID)).toBe(true);
    expect(gone).toEqual([`${ID}.pdf`, `${ID}/1.jpg`, `${ID}/2.jpg`]);
    expect(await listFiles(db)).toEqual([]);
    expect((await publishedDocs(db)).calendar!.events[0]!.links).toEqual([{ label: "Map", href: "https://x.fi/map" }]);
    expect(await siteVersion(db)).toBeGreaterThan(before);
  });
  it("does not publish other changes, or stop the editor from saving", async () => {
    const d = withPdf("2027-06-10");
    d.events[0]!.name = "Not ready yet";
    await saveDoc(db, "calendar", d, 1, NOW);
    await deleteFile(db, store, ID);
    expect((await publishedDocs(db)).calendar!.events[0]!.name).not.toBe("Not ready yet");
    d.events[0]!.links = [];
    expect(await saveDoc(db, "calendar", d, 2, NOW)).toMatchObject({ ok: true });
  });
  it("can be tried again when the store fails", async () => {
    await expect(deleteFile(db, { delete: async () => { throw new Error("down"); } }, ID)).rejects.toThrow("down");
    expect((await listFiles(db)).length).toBe(1);
    expect(await deleteFile(db, store, ID)).toBe(true);
  });
  it("says so when there is no such file", async () => {
    expect(await deleteFile(db, store, "pdf-zzzzzzzzzzzz")).toBe(false);
    expect(gone).toEqual([]);
  });
});
