import { describe, expect, it } from "vitest";
import { applyMinistries, checkMinistries, ministriesOf, ministriesSchema, pageFor, slugFor, type MinistryDraft } from "../src/admin/ministries";
import { content } from "../src/content/site";

const fresh = () => ministriesOf(content);
const extra = (more: Partial<MinistryDraft> = {}): MinistryDraft => ({ ...structuredClone(fresh().items[1]!), slug: "choir", name: "Choir", coordinator: "", example: false, ...more });

describe("the ministries as the admin edits them", () => {
  it("changes nothing when nothing is edited", () => {
    expect(ministriesSchema.parse(fresh())).toEqual(fresh());
    expect(applyMinistries(content, fresh())).toEqual(content);
    expect(checkMinistries(fresh())).toEqual([]);
  });
  it("changes a page's words, photo, facts, button and coordinator", () => {
    const d = fresh(), y = d.items[1]!;
    Object.assign(y, { name: " Youth Nights ", photo: "up-abc", focus: "40% 20%", about: "One.\n\nTwo.\n", coordinator: "" });
    y.facts = [{ label: "When", value: "Fridays", note: " " }, { label: "Where", value: "Matinkylä", note: "By the metro" }];
    y.button = { label: "Sign up", href: "https://example.org/x" };
    expect(applyMinistries(content, d).ministryPages[1]).toMatchObject({
      slug: "youth", name: "Youth Nights", image: "up-abc", focus: "40% 20%", about: ["One.", "Two."],
      facts: [{ label: "When", value: "Fridays" }, { label: "Where", value: "Matinkylä", note: "By the metro" }], action: { label: "Sign up", href: "https://example.org/x" },
    });
    expect(applyMinistries(content, d).ministryPages[1]!.coordinator).toBeUndefined();
  });
  it("a ministry taken off the site leaves the church pages, and its circle on Home opens nothing", () => {
    const d = fresh();
    d.items.find((m) => m.slug === "youth")!.on = false;
    const c = applyMinistries(content, d);
    expect(c.ministryPages.some((m) => m.slug === "youth")).toBe(false);
    for (const x of c.churches) expect(x.ministries).not.toContain("youth");
    expect(c.ministries.items.find((m) => m.label === "Youth")!.href).toBeUndefined();
    expect(content.ministries.items.find((m) => m.label === "Youth")!.href).toBe("/ministries/youth/");
  });
  it("a ministry for one church only shows on that church's page", () => {
    const d = fresh();
    d.items.find((m) => m.slug === "youth")!.church = "espoo";
    const [espoo, helsinki] = ["espoo", "helsinki"].map((s) => applyMinistries(content, d).churches.find((c) => c.slug === s)!.ministries);
    expect(espoo).toContain("youth");
    expect(helsinki).not.toContain("youth");
  });
  it("a new ministry gets its page, and the circle with its name opens it", () => {
    const d = fresh(), home = structuredClone(content);
    d.items.push(extra());
    home.ministries.items.push({ label: "choir", icon: "music" });
    const c = applyMinistries(home, d);
    expect(c.ministryPages.at(-1)).toMatchObject({ slug: "choir", added: true });
    expect(c.ministries.items.at(-1)!.href).toBe("/ministries/choir/");
    // "No page" stays as chosen for the site's first ministries.
    expect(pageFor(c.ministryPages, "Youth")).toBe("");
  });
  it("makes an address from any name", () => {
    expect(slugFor("Café & Games", [])).toBe("cafe-games");
    expect(slugFor("Youth", ["youth", "youth-2"])).toBe("youth-3");
    expect(slugFor("王小明", [])).toBe("ministry");
    expect(slugFor("x".repeat(90), ["x".repeat(50)])).toMatch(/^[a-z0-9-]{1,60}$/);
  });
  it("says what is missing in plain words, but not for one that is off", () => {
    const d = fresh(), empty = extra({ slug: "ministry", name: "", photo: "", when: "", short: "", line: "", aboutLine: "", lead: "", about: "", facts: [{ label: "", value: "", note: "" }], button: { label: "", href: "https://" } });
    d.items = [d.items[0]!, empty];
    expect(checkMinistries(d).map((p) => p.field)).toEqual(["name", "photo", "line", "when", "short", "aboutLine", "lead", "about", "facts", "facts.0.label", "facts.0.value", "button.label", "button.href"].map((f) => `items.1.${f}`));
    empty.on = false;
    expect(checkMinistries(d)).toEqual([]);
    d.items = [empty];
    expect(checkMinistries(d).map((p) => p.field)).toEqual(["items"]);
  });
  it("finds two with the same name and refuses a dangerous link", () => {
    const d = fresh();
    d.items.push(extra({ name: "youth " }), extra({ slug: "x", name: "X", button: { label: "Go", href: "javascript:alert(1)" } }));
    expect(checkMinistries(d).map((p) => p.field)).toEqual([`items.${d.items.length - 2}.name`, `items.${d.items.length - 1}.button.href`]);
    expect(applyMinistries(content, d).ministryPages.at(-1)!.action.href).toBe("/contact/#write");
  });
});
