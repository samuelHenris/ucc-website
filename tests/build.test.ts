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

function idOrder(html: string, ids: string[]): number[] {
  return ids.map((id) => html.indexOf(`id="${id}"`));
}

describe("home page", () => {
  it("has the designed sections in order", async () => {
    const html = (await readDist()).get("index.html")!;
    const pos = idOrder(html, ["hero", "mission", "churches", "about", "events"]);
    expect(pos.every((p) => p >= 0), String(pos)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });

  it("links the hero buttons to both church pages", async () => {
    const html = (await readDist()).get("index.html")!;
    const hero = html.slice(html.indexOf('id="hero"'), html.indexOf('id="mission"'));
    expect(hero).toContain('href="/ucc-website/espoo/"');
    expect(hero).toContain('href="/ucc-website/helsinki/"');
  });
});
