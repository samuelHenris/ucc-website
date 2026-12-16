import { ministries } from "../src/content/ministries";
import { describe, expect, it } from "vitest";
import { media } from "../src/content/media";
import { placeholderReport, siteSchema } from "../src/content/schema";
import { content } from "../src/content/site";

function mediaIds(c: typeof content): string[] {
  const ids: string[] = [];
  for (const ch of c.churches) {
    ids.push(ch.heroImage, ch.cardImage, ch.welcomeImage, ch.page.visitImage, ch.page.liveImage);
  }
  ids.push(c.homeHeroImage, ...ministries.map((m) => m.image));
  for (const p of c.about.leadership) if (p.image) ids.push(p.image);
  return ids;
}

describe("site content", () => {
  it("parses against the schema", () => {
    expect(() => siteSchema.parse(content)).not.toThrow();
  });

  it("marks only the tagline, mission, pastor verse and Serving teams as placeholders", () => {
    expect(placeholderReport(content)).toEqual(["site.tagline", "mission", "pastor.verse", "pastor.tiers.3.teams"]);
  });

  it("references only media that exist", () => {
    for (const id of mediaIds(content)) expect(Object.keys(media), id).toContain(id);
  });

  it("every church ministry has its own page", () => {
    const slugs = new Set(ministries.map((m) => m.slug));
    expect(slugs.size).toBe(ministries.length);
    for (const ch of content.churches) for (const s of ch.ministries) expect([...slugs], `${ch.slug}: ${s}`).toContain(s);
    for (const m of content.ministries.items) expect(m.href, m.label).toMatch(/^\/ministries\/[a-z-]+\/$/);
  });

  it("gives every image alt text", () => {
    for (const [id, m] of Object.entries(media)) expect(m.alt.trim(), id).not.toBe("");
  });

  it("publishes only ucclife.fi email addresses", () => {
    const emails = [
      ...content.contact.emails.map((e) => e.address),
      ...content.about.leadership.flatMap((p) => (p.email ? [p.email] : [])),
    ];
    expect(emails.length).toBeGreaterThan(0);
    for (const e of emails) expect(e).toMatch(/@ucclife\.fi$/);
  });
});
