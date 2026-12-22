import { beforeEach, describe, expect, it } from "vitest";
import { blankService, type SundayDraft } from "../src/admin/draft";
import { hashPassword, isSignedIn, login, logout } from "../src/server/auth";
import type { Db } from "../src/server/db";
import { discardChanges, getSunday, publishSunday, publishedServices, publishedWeeks, saveDraft, takeDown } from "../src/server/sundays";
import { testDb } from "./helpers/d1";

const NOW = new Date("2026-12-22T10:00:00Z");
const later = (min: number) => new Date(NOW.getTime() + min * 60_000);
let db: Db;
beforeEach(() => { db = testDb(); });

describe("password login", () => {
  const GOOD = "correct horse battery";
  beforeEach(async () => {
    const { hash, salt } = await hashPassword(GOOD);
    await db.prepare("INSERT INTO admin (id, password_hash, password_salt, updated_at) VALUES (1, ?, ?, ?)").bind(hash, salt, NOW.toISOString()).run();
  });

  it("lets the right password in, and nothing else", async () => {
    const r = await login(db, GOOD, "1.1.1.1", NOW);
    expect(r.ok).toBe(true);
    if (r.ok) expect(await isSignedIn(db, r.token, NOW)).toBe(true);
    for (const bad of ["nope", "", GOOD.toUpperCase()]) expect(await login(db, bad, "1.1.1.1", NOW), bad).toEqual({ ok: false, reason: "wrong" });
  });
  it("lets nobody in before a password has been set", async () => {
    await db.prepare("DELETE FROM admin").run();
    expect(await login(db, "", "1.1.1.1", NOW)).toEqual({ ok: false, reason: "wrong" });
  });
  it("there is only ever one password", async () => {
    await expect(db.prepare("INSERT INTO admin (id, password_hash, password_salt, updated_at) VALUES (2, 'x', 'x', 'x')").run()).rejects.toThrow();
  });
  it("stops guessing after five tries, without locking out the church at another address", async () => {
    for (let i = 0; i < 5; i++) await login(db, "nope", "1.1.1.1", NOW);
    expect(await login(db, GOOD, "1.1.1.1", NOW)).toEqual({ ok: false, reason: "wait" });
    expect((await login(db, GOOD, "2.2.2.2", NOW)).ok).toBe(true);
    expect((await login(db, GOOD, "1.1.1.1", later(16))).ok).toBe(true);
  });
  it("slows down guessing spread over many addresses", async () => {
    for (let i = 0; i < 100; i++) await db.prepare("INSERT INTO login_attempts (ip, at) VALUES (?, ?)").bind(`9.9.9.${i}`, later(-1).toISOString()).run();
    expect(await login(db, "nope", "3.3.3.3", NOW)).toEqual({ ok: false, reason: "wait" });
  });
  it("never stores the session token itself, and forgets it on logout and expiry", async () => {
    const r = await login(db, GOOD, "1.1.1.1", NOW);
    if (!r.ok) throw new Error("login failed");
    const rows = await db.prepare("SELECT * FROM admin_sessions").all();
    expect(JSON.stringify(rows.results)).not.toContain(r.token);
    expect(await isSignedIn(db, r.token, later(60 * 24 * 15))).toBe(false);
    await logout(db, r.token);
    expect(await isSignedIn(db, r.token, NOW)).toBe(false);
    expect(await isSignedIn(db, undefined, NOW)).toBe(false);
  });
});

describe("Sundays", () => {
  const good = (title = "Good news"): SundayDraft => ({
    mode: "separate",
    services: { espoo: { ...blankService("espoo"), sermonTitle: title, order: [{ kind: "sermon", title: "", detail: "", words: "" }] } },
  });

  it("a draft stays off the site until it is published", async () => {
    await saveDraft(db, "2026-12-27", good(), 0, NOW);
    expect(await publishedWeeks(db)).toEqual([]);
    expect(await publishSunday(db, "2026-12-27", 1, NOW)).toMatchObject({ ok: true });
    expect(await publishedWeeks(db)).toEqual([{ date: "2026-12-27", churches: ["espoo"] }]);
    expect((await publishedServices(db, "2026-12-27"))[0]!.sermon.title).toBe("Good news");
  });
  it("edits after publishing wait for the next publish", async () => {
    await saveDraft(db, "2026-12-27", good(), 0, NOW);
    await publishSunday(db, "2026-12-27", 1, NOW);
    await saveDraft(db, "2026-12-27", good("Better news"), 1, NOW);
    expect((await publishedServices(db, "2026-12-27"))[0]!.sermon.title).toBe("Good news");
    expect((await getSunday(db, "2026-12-27"))!.changed).toBe(true);
    await publishSunday(db, "2026-12-27", 2, NOW);
    expect((await publishedServices(db, "2026-12-27"))[0]!.sermon.title).toBe("Better news");
    expect((await getSunday(db, "2026-12-27"))!.changed).toBe(false);
  });
  it("will not overwrite work saved in another window", async () => {
    await saveDraft(db, "2026-12-27", good("First"), 0, NOW);
    expect(await saveDraft(db, "2026-12-27", good("Second"), 0, NOW)).toEqual({ ok: false, reason: "conflict" });
    await saveDraft(db, "2026-12-27", good("Third"), 1, NOW);
    expect(await saveDraft(db, "2026-12-27", good("Fourth"), 1, NOW)).toEqual({ ok: false, reason: "conflict" });
    expect((await getSunday(db, "2026-12-27"))!.draft.services.espoo!.sermonTitle).toBe("Third");
  });
  it("will not publish something incomplete", async () => {
    await saveDraft(db, "2026-12-27", good(""), 0, NOW);
    expect(await publishSunday(db, "2026-12-27", 1, NOW)).toMatchObject({ ok: false, reason: "problems" });
    expect(await publishedWeeks(db)).toEqual([]);
  });
  it("can take a Sunday off the site and keep the draft, or go back to what is live", async () => {
    await saveDraft(db, "2026-12-27", good(), 0, NOW);
    await publishSunday(db, "2026-12-27", 1, NOW);
    await saveDraft(db, "2026-12-27", good("Oops"), 1, NOW);
    await discardChanges(db, "2026-12-27", NOW);
    expect((await getSunday(db, "2026-12-27"))!.draft.services.espoo!.sermonTitle).toBe("Good news");
    await takeDown(db, "2026-12-27", NOW);
    expect(await publishedWeeks(db)).toEqual([]);
    expect(await getSunday(db, "2026-12-27")).not.toBeNull();
  });
});
