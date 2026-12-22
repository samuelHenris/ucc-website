import { describe, expect, it } from "vitest";
import { announcements } from "../src/content/announcements";
import { sizedSrc } from "../src/content/sized";
import { content } from "../src/content/site";
import { readDist } from "./helpers/dist";

describe("the admin and the demo", () => {
  it("the GitHub demo has no admin pages", async () => {
    expect([...(await readDist()).keys()].filter((p) => p.startsWith("admin"))).toEqual([]);
  });
  it("photos on live-built pages have a ready-sized copy", () => {
    for (const c of content.churches) expect(sizedSrc(c.page.liveImage)).toBeTruthy();
    for (const a of announcements) if (a.feature) expect(sizedSrc(a.feature.image)).toBeTruthy();
  });
});
