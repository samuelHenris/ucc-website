import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { url } from "../src/lib/url";
import { DIST, readDist } from "./helpers/dist";

describe("built site", () => {
  it("every page is noindex", async () => {
    const pages = await readDist();
    expect(pages.size).toBeGreaterThan(0);
    for (const [path, html] of pages) {
      expect(html, path).toContain('<meta name="robots" content="noindex, nofollow">');
    }
  });

  it("has no robots.txt", () => {
    expect(existsSync(`${DIST}robots.txt`)).toBe(false);
  });
});

describe("url helper", () => {
  it("prefixes the base path", () => {
    expect(url("/")).toBe("/ucc-website/");
    expect(url("/about/")).toBe("/ucc-website/about/");
    expect(url("about/")).toBe("/ucc-website/about/");
  });
});
