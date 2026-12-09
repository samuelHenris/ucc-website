import { describe, expect, it } from "vitest";
import { media } from "../src/content/media";
import { placeholderReport, siteSchema } from "../src/content/schema";
import { content } from "../src/content/site";

function mediaIds(c: typeof content): string[] {
  const ids: string[] = [];
  for (const ch of c.churches) {
    ids.push(ch.heroImage, ch.cardImage, ch.welcomeImage, ...ch.ministries.map((m) => m.image));
  }
  ids.push(c.homeHeroImage);
  for (const p of c.about.leadership) if (p.image) ids.push(p.image);
  return ids;
}

describe("site content", () => {
  it("parses against the schema", () => {
    expect(() => siteSchema.parse(content)).not.toThrow();
  });

  it("marks only the tagline and mission as placeholders", () => {
    expect(placeholderReport(content)).toEqual(["site.tagline", "mission"]);
  });

  it("references only media that exist", () => {
    for (const id of mediaIds(content)) expect(Object.keys(media), id).toContain(id);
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
