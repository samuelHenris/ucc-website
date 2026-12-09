import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { DIST, readDist } from "./helpers/dist";

const BASE = "/ucc-website/";
const ids = (html: string) => new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
const fileFor = (path: string) => {
  const rel = path.slice(BASE.length);
  return rel === "" || rel.endsWith("/") ? join(rel, "index.html") : rel;
};
/** Page text with tags, scripts and styles removed. */
const text = (html: string) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ");

describe("whole site", () => {
  it("internal links resolve", async () => {
    const pages = await readDist();
    const problems: string[] = [];
    for (const [page, html] of pages) {
      for (const [, attr, value] of html.matchAll(/\b(href|src|srcset)="([^"]+)"/g)) {
        const urls = attr === "srcset" ? value.split(",").map((s) => s.trim().split(/\s+/)[0]) : [value];
        for (const u of urls) {
          if (u.startsWith("#")) {
            if (u.length > 1 && !ids(html).has(u.slice(1))) problems.push(`${page}: ${u}`);
            continue;
          }
          if (!u.startsWith("/")) continue;
          if (!u.startsWith(BASE)) { problems.push(`${page}: ${u} (no base)`); continue; }
          const [path, frag] = u.split("#");
          const target = fileFor(path.split("?")[0]);
          if (!existsSync(join(DIST, target))) { problems.push(`${page}: ${u} (missing)`); continue; }
          if (frag && !ids(pages.get(target) ?? "").has(frag)) problems.push(`${page}: ${u} (no #${frag})`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it("images have alt", async () => {
    for (const [page, html] of await readDist()) {
      for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
        const alt = tag.match(/\balt="([^"]+)"/);
        expect(alt, `${page}: ${tag}`).not.toBeNull();
      }
    }
  });

  it("no private details", async () => {
    for (const [page, html] of await readDist()) expect(html, page).not.toMatch(/gmail\.com|om\.org|(\+358\s?4\d|\b04\d)[\d\s]{6,}/);
  });

  it("no Google Fonts", async () => {
    for (const [page, html] of await readDist()) expect(html, page).not.toContain("fonts.googleapis.com");
  });

  it("no em dashes", async () => {
    for (const [page, html] of await readDist()) expect(text(html), page).not.toContain("—");
  });
});
