import { describe, expect, it } from "vitest";
import { applyLeadership, checkLeadership, firstName, leadershipOf, leadershipSchema, type Person } from "../src/admin/leadership";
import { ministries } from "../src/content/ministries";
import { content } from "../src/content/site";
import { bioKey, initials, personId } from "../src/lib/person";

const fresh = () => leadershipOf(content);
const extra: Person = { id: "p-abcdefgh", name: "Grace Lee", role: "Deacon", church: "helsinki", photo: "", focus: "", email: "", bio: "", about: false };

describe("the Senior Pastor page as the admin edits it", () => {
  it("changes nothing when nothing is edited", () => {
    expect(leadershipSchema.parse(fresh())).toEqual(fresh());
    expect(applyLeadership(content, fresh())).toEqual(content);
    expect(checkLeadership(fresh())).toEqual([]);
  });
  it("writes the pastor's name and photo once, for the page and the tree", () => {
    const d = fresh(), p = d.levels[0]!.people[0]!;
    p.name = "Dr. John Smith"; p.photo = "up-abc"; p.focus = "40% 20%";
    const c = applyLeadership(content, d);
    expect(c.pastor).toMatchObject({ id: "shaun-rossi", name: "Dr. John Smith", image: "up-abc", focus: "40% 20%", write: { label: "Write to John" } });
    expect(c.about.leadership[0]).toMatchObject({ id: "shaun-rossi", name: "Dr. John Smith", image: "up-abc", onAbout: true });
  });
  it("keeps a coordinator when the name changes", () => {
    const d = fresh(), youth = ministries.find((m) => m.slug === "youth")!;
    const p = d.levels.flatMap((l) => l.people).find((x) => x.id === youth.coordinator)!;
    p.name = "Olivia Virtanen";
    const again = leadershipOf(applyLeadership(content, d));
    expect(again).toEqual(d);
    expect(applyLeadership(content, d).about.leadership.find((l) => personId(l) === youth.coordinator)!.name).toBe("Olivia Virtanen");
  });
  it("every coordinator is someone in the list", () => {
    const ids = content.about.leadership.map(personId);
    for (const m of ministries) if (m.coordinator) expect(ids, m.slug).toContain(m.coordinator);
  });
  it("adds, moves and removes people", () => {
    const d = fresh();
    d.levels[3]!.people.push(extra);
    d.levels[1]!.people.push(d.levels[2]!.people.shift()!);
    const c = applyLeadership(content, d);
    expect(c.pastor.tiers[1]!.people).toEqual(["daniel-ottoson", "miriam-brown"]);
    expect(c.pastor.tiers[3]!.people).toEqual(["sean-de-villiers", "p-abcdefgh"]);
    expect(c.about.leadership.at(-1)).toEqual({ id: "p-abcdefgh", name: "Grace Lee", role: "Deacon", congregation: "Helsinki" });
  });
  it("says what is missing in plain words", () => {
    const d = fresh();
    d.line = ""; d.ref = ""; d.facts.push({ label: "", value: "" }); d.facts.shift();
    d.levels[3]!.people.push({ ...extra, name: "", role: "", email: "x", about: true }, { ...extra, id: "p-2", name: "Shaun Rossi" });
    expect(checkLeadership(d).map((p) => p.field)).toEqual(["line", "facts.2.label", "facts.2.value", "ref", "levels.3.people.1.name", "levels.3.people.1.role", "levels.3.people.1.email", "levels.3.people.1.photo", "levels.3.people.2.name"]);
  });
  it("does not let the pastor be lost", () => {
    const d = fresh();
    d.levels[0]!.people = [];
    expect(checkLeadership(d).map((p) => p.field)).toEqual(["pastor"]);
    expect(applyLeadership(content, d).pastor.name).toBe("Shaun Rossi");
  });
  it("an empty verse leaves the band out; teams stop being examples once confirmed", () => {
    const d = fresh();
    d.verse = ""; d.ref = ""; d.levels[3]!.example = false; d.levels[2]!.teams = " Ushers \n\n";
    const c = applyLeadership(content, d);
    expect(c.pastor.verse).toBeUndefined();
    expect(c.pastor.tiers[3]!.teams!.placeholder).toBe(false);
    expect(c.pastor.tiers[2]!.teams!.value).toEqual(["Ushers"]);
  });
  it("copes with every kind of name", () => {
    expect(firstName("Pastor John Smith")).toBe("John");
    expect(firstName("")).toBe("");
    expect(initials("")).toBe("");
    expect(initials("王 小明")).toBe("王小");
    expect(bioKey({ id: "p-1", name: "王小明" })).toBe("p-1");
  });
});
