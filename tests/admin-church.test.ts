import { describe, expect, it } from "vitest";
import { applyChurch, checkChurch, churchOf, churchSchema, usualOf } from "../src/admin/church";
import { applyHome, homeOf } from "../src/admin/content";
import { copyToNewDate, fromBulletins, USUAL } from "../src/admin/draft";
import { bulletins } from "../src/content/bulletin";
import { content } from "../src/content/site";
import { withServiceTimes } from "../src/lib/site-times";

const espoo = (c = content) => c.churches.find((x) => x.slug === "espoo")!;

describe("the church pages as the admin edits them", () => {
  it("change nothing when nothing is edited", () => {
    for (const s of ["espoo", "helsinki"] as const) {
      const d = churchOf(content, s);
      expect(churchSchema.parse(d)).toEqual(d);
      expect(checkChurch(d)).toEqual([]);
      expect(applyChurch(content, s, d)).toEqual(content);
    }
  });
  it("one new time reaches the page, the menu and new Sundays, and leaves the other church alone", () => {
    const d = churchOf(content, "espoo"); d.time = "11:00"; d.venue = "New Hall"; d.address = "Uusikatu 1, 02200 Espoo";
    const c = applyChurch(content, "espoo", d);
    expect(espoo(c).service).toMatchObject({ time: "11:00", venue: "New Hall", address: "Uusikatu 1, 02200 Espoo" });
    expect(espoo(c).service.geo).toBeUndefined();
    const menu = JSON.stringify(c.site.menu);
    expect(menu).toContain("UCC Espoo, 11:00"); expect(menu).toContain("UCC Helsinki, 16:00"); expect(menu).not.toContain("10:30");
    expect(withServiceTimes("Espoo 10:30, Helsinki 16:00", c)).toBe("Espoo 11:00, Helsinki 16:00");
    expect(c.churches[1]).toEqual(content.churches[1]);
    const next = copyToNewDate(fromBulletins(bulletins.filter((b) => b.date === bulletins[0]!.date)), usualOf(c));
    expect(next.services.espoo).toMatchObject({ time: "11:00", place: "New Hall, Matinkylä" });
    expect(next.services.helsinki).toMatchObject(USUAL.helsinki);
  });
  it("the usual time and place are the ones the site has always had", () => expect(usualOf(content)).toEqual(USUAL));
  it("the line on the photo stays when Home changes its own short description", () => {
    const d = churchOf(content, "espoo"), h = homeOf(content); h.churches.espoo.tagline = "By the metro";
    const c = applyChurch(applyHome(content, h), "espoo", d);
    expect(espoo(c).tagline).toBe("By the metro"); expect(espoo(c).page.line).toBe(espoo().tagline);
  });
  it("a new photo at the top drops the old photo's credit", () => {
    const d = churchOf(content, "espoo"); d.hero = "up-abc123";
    expect(espoo(applyChurch(content, "espoo", d)).page.heroCredit).toBeUndefined();
  });
  it("the welcome team: real names with an optional photo; an empty list leaves no trace", () => {
    const { team: _, ...old } = churchOf(content, "espoo");
    expect(churchSchema.parse(old).team).toEqual([]);
    const d = churchOf(content, "espoo"); d.team = [{ name: " Test Person ", photo: "up-abc123", focus: "50% 20%" }, { name: "Second", photo: "", focus: "10% 10%" }];
    const c = applyChurch(content, "espoo", d);
    expect(espoo(c).welcomeTeam).toEqual([{ name: "Test Person", photo: "up-abc123", focus: "50% 20%" }, { name: "Second" }]);
    d.team[1]!.name = " "; expect(checkChurch(d).map((p) => p.field)).toEqual(["team.1.name"]);
    d.team = []; expect(espoo(applyChurch(c, "espoo", d)).welcomeTeam).toBeUndefined();
  });
  it("says what is missing", () => {
    const d = churchOf(content, "helsinki"); d.time = ""; d.visit = [{ title: "", note: "" }]; d.ministries = [];
    expect(checkChurch(d).map((p) => p.field)).toEqual(["time", "visit", "visit.0.title", "ministries"]);
  });
});
