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
    const pos = idOrder(html, ["hero", "mission", "life", "churches", "about", "events"]);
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

describe("church pages", () => {
  it("builds a page for each congregation", async () => {
    const pages = await readDist();
    expect(pages.has("espoo/index.html")).toBe(true);
    expect(pages.has("helsinki/index.html")).toBe(true);
  });

  it("has the designed sections in order", async () => {
    const pages = await readDist();
    for (const page of ["espoo/index.html", "helsinki/index.html"]) {
      const pos = idOrder(pages.get(page) ?? "", ["about", "welcome", "this-sunday", "ministries", "events"]);
      expect(pos.every((p) => p >= 0), `${page} ${pos}`).toBe(true);
      expect([...pos].sort((a, b) => a - b), page).toEqual(pos);
    }
  });

  it("shows each congregation's service time and address", async () => {
    const pages = await readDist();
    const espoo = pages.get("espoo/index.html") ?? "";
    const helsinki = pages.get("helsinki/index.html") ?? "";
    expect(espoo).toContain("10:30");
    expect(espoo).toContain("Matinkartanontie 13 C");
    expect(helsinki).toContain("16:00");
    expect(helsinki).toContain("Annankatu 7");
  });

  it("embeds no YouTube player while no welcome video is set", async () => {
    const pages = await readDist();
    for (const page of ["espoo/index.html", "helsinki/index.html"]) expect(pages.get(page) ?? "").not.toContain("<iframe");
  });
});

describe("about page", () => {
  it("has the about sections in order", async () => {
    const html = (await readDist()).get("about/index.html") ?? "";
    const pos = idOrder(html, ["mission", "distinctives", "beliefs", "story", "family", "leadership", "visitors"]);
    expect(pos.every((p) => p >= 0), String(pos)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });

  it("names the leadership team", async () => {
    const html = (await readDist()).get("about/index.html") ?? "";
    for (const name of ["Shaun Rossi", "Daniel Ottoson", "Miriam Brown"]) expect(html).toContain(name);
  });
});

describe("giving and contact", () => {
  it("giving shows the IBAN and fundraising permit", async () => {
    const html = (await readDist()).get("giving/index.html") ?? "";
    expect(html).toContain("FI98 1112 3000 3403 87");
    expect(html).toContain("RA/2024/1279");
  });

  it("contact shows both addresses and only ucclife.fi emails", async () => {
    const html = (await readDist()).get("contact/index.html") ?? "";
    expect(html).toContain("Matinkartanontie 13 C");
    expect(html).toContain("Annankatu 7");
    const emails = html.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [];
    expect(emails.length).toBeGreaterThan(0);
    for (const e of emails) expect(e).toMatch(/@ucclife\.fi$/);
  });
});

describe("logo and church switch", () => {
  it("every page shows the UCC logo and the Espoo/Helsinki switch", async () => {
    for (const [page, html] of await readDist()) {
      expect(html, page).toMatch(/<img[^>]+alt="United Community Church logo"/);
      const sw = html.slice(html.indexOf("data-church-switch"), html.indexOf("data-church-switch") + 800);
      expect(sw, page).toContain('href="/ucc-website/espoo/"');
      expect(sw, page).toContain('href="/ucc-website/helsinki/"');
    }
  });

  it("Home has a Sunday strip and an events list for each choice", async () => {
    const html = (await readDist()).get("index.html")!;
    for (const c of ["all", "espoo", "helsinki"]) {
      expect(html).toContain(`data-for="${c}" data-kind="sunday"`);
      expect(html).toContain(`data-for="${c}" data-kind="events"`);
    }
  });
});

describe("warm header", () => {
  it("every page has both logos, the day/night toggle, and the switch beside the nav", async () => {
    for (const [page, html] of await readDist()) {
      expect(html, page).toMatch(/<img[^>]+class="[^"]*logo-day/);
      expect(html, page).toMatch(/<img[^>]+class="[^"]*logo-night/);
      expect(html, page).toContain("data-theme-toggle");
      const start = html.indexOf("data-header-links");
      const links = html.slice(start, html.indexOf('class="end'));
      expect(start, page).toBeGreaterThan(0);
      expect(links, page).toContain("Giving");
      const end = html.slice(html.indexOf('class="end'), html.indexOf("</header>"));
      expect(end, page).toContain("data-church-switch");
      expect(end, page).toContain("data-theme-toggle");
    }
  });

  it("Home has a full-screen hero", async () => {
    const html = (await readDist()).get("index.html")!;
    expect(html).toMatch(/id="hero"[^>]*class="[^"]*hero--full|class="[^"]*hero--full[^"]*"[^>]*id="hero"/);
  });
});

describe("hero videos", () => {
  it("Espoo and Helsinki play a muted looping video with a pause button", async () => {
    const pages = await readDist();
    for (const [page, file] of [["espoo/index.html", "espoo.mp4"], ["helsinki/index.html", "helsinki.mp4"]]) {
      const html = pages.get(page) ?? "";
      expect(html, page).toMatch(/<video[^>]*autoplay[^>]*muted[^>]*loop[^>]*playsinline/);
      expect(html, page).toContain(`src="/ucc-website/videos/${file}"`);
      expect(html, page).toContain("data-hero-pause");
      expect(existsSync(`${DIST}videos/${file}`), file).toBe(true);
    }
  });
});

describe("Home opens on the Töölönlahti video", () => {
  it("plays a muted looping video with a pause button, a still from the same video as its poster", async () => {
    const home = (await readDist()).get("index.html")!;
    const hero = home.slice(home.indexOf('id="hero"'), home.indexOf('id="sunday"'));
    expect(hero).toMatch(/<video[^>]*autoplay[^>]*muted[^>]*loop[^>]*playsinline/);
    expect(hero).toContain('src="/ucc-website/videos/home.mp4"');
    expect(hero).toMatch(/<button[^>]*data-hero-pause/);
    expect(hero).toMatch(/<video[^>]*poster="[^"]*toolonlahti/);
    expect(home).toContain('data-video-espoo="/ucc-website/videos/espoo.mp4"');
    expect(home).toContain('data-video-helsinki="/ucc-website/videos/helsinki.mp4"');
  });
  it("uses no photo that needs a credit, so the footer has no credit line", async () => {
    const home = (await readDist()).get("index.html")!;
    const footer = home.slice(home.indexOf("<footer"));
    expect(footer).not.toContain("JKorpimies");
    expect(footer).not.toContain('class="credits"');
    expect(home).not.toContain("seurasaari");
  });
});

describe("home polish", () => {
  it("logo is the original file, not a resized copy", async () => {
    const html = (await readDist()).get("index.html")!;
    const logos = [...html.matchAll(/<img[^>]+class="[^"]*logo-(?:day|night)[^"]*"[^>]*>/g)].map((m) => m[0]);
    expect(logos.length).toBe(4);
    for (const tag of logos) expect(tag).toMatch(/src="\/ucc-website\/logo\/(logo|mark)-(blue|white)\.png"/);
  });

  it("tab icon follows light and dark mode", async () => {
    for (const [page, html] of await readDist()) {
      expect(html, page).toMatch(/<link[^>]+rel="icon"[^>]+media="\(prefers-color-scheme: dark\)"/);
      expect(html, page).toMatch(/<link[^>]+rel="icon"[^>]+media="\(prefers-color-scheme: light\)"/);
    }
  });

  it("hero church buttons look the same until a church is chosen", async () => {
    const html = (await readDist()).get("index.html")!;
    const hero = html.slice(html.indexOf('id="hero"'), html.indexOf('id="sunday"'));
    const btns = [...hero.matchAll(/<a[^>]+data-hero-church="(espoo|helsinki)"[^>]*>/g)].map((m) => m[0]);
    expect(btns.length).toBe(2);
    const cls = btns.map((b) => b.match(/class="([^"]+)"/)![1].split(/\s+/).filter((c) => c.startsWith("btn--")).join());
    expect(cls[0]).toBe(cls[1]);
  });

  it("Espoo and Helsinki each have their own video", async () => {
    const pages = await readDist();
    const src = (p: string) => (pages.get(p) ?? "").match(/<source src="([^"]+)"/)?.[1];
    const files = [src("espoo/index.html"), src("helsinki/index.html")];
    expect(files.every(Boolean), String(files)).toBe(true);
    expect(new Set(files).size, String(files)).toBe(2);
  });

  it("Home events are a two-week day strip with a panel per event day, for every choice", async () => {
    const html = (await readDist()).get("index.html")!;
    for (const c of ["all", "espoo", "helsinki"]) {
      const start = html.indexOf(`data-for="${c}" data-kind="events"`);
      expect(start, c).toBeGreaterThan(0);
      const end = html.indexOf(`data-kind="events"`, start + 30);
      const block = html.slice(start, end > 0 ? end : html.indexOf("</section>", start));
      expect((block.match(/data-day-index=/g) ?? []).length, c).toBe(14);
      expect((block.match(/data-weekly=/g) ?? []).length, c).toBe(7);
      expect(block, c).toMatch(/data-panel="2026-12-\d\d"[\s\S]*<img/);
      expect(block, c).toContain('href="data:text/calendar');
    }
    const helsinki = html.slice(html.indexOf('data-for="helsinki" data-kind="events"'));
    expect(helsinki.slice(0, helsinki.indexOf("</section>"))).not.toContain("Youth Christmas Party");
  });
});

describe("about page redesign", () => {
  const about = async () => (await readDist()).get("about/index.html") ?? "";

  it("has a sticky bar linking to every section", async () => {
    const html = await about();
    const bar = html.slice(html.indexOf("data-subnav"), html.indexOf("</nav>", html.indexOf("data-subnav")));
    for (const id of ["mission", "distinctives", "beliefs", "story", "family", "leadership", "visitors"]) expect(bar, id).toContain(`href="#${id}"`);
  });

  it("shows the full mission statement on About and Home", async () => {
    const pages = await readDist();
    const words = "forming disciples in community, on mission to extend God";
    expect(pages.get("about/index.html")).toContain(words);
    expect(pages.get("index.html")).toContain(words);
  });

  it("lists all nine beliefs as open-and-close items, each with Bible references", async () => {
    const html = await about();
    const beliefs = html.slice(html.indexOf('id="beliefs"'), html.indexOf('id="story"'));
    const items = beliefs.match(/<details/g) ?? [];
    expect(items.length).toBe(9);
    expect((beliefs.match(/class="refs/g) ?? []).length).toBe(9);
    expect(beliefs).toContain("Deuteronomy 6:4");
  });

  it("tells the history as a timeline from 2007 to 2019", async () => {
    const html = await about();
    const story = html.slice(html.indexOf('id="story"'), html.indexOf('id="family"'));
    for (const y of ["2007", "2008", "2009", "2013", "2019"]) expect(story, y).toContain(y);
  });

  it("uses the Doré landscape behind the title", async () => {
    expect(await about()).toMatch(/<img[^>]+landscape[^>]+alt="[^"]+"/);
  });
});

describe("Life at UCC photo ring", () => {
  it("shows at least six captioned UCC photos, a zoom switch, and turns with the arrow keys", async () => {
    const html = (await readDist()).get("index.html")!;
    const life = html.slice(html.indexOf('id="life"'), html.indexOf('id="churches"'));
    const cards = life.match(/<figure[^>]*class="[^"]*ring-card/g) ?? [];
    expect(cards.length).toBeGreaterThanOrEqual(6);
    expect((life.match(/<figcaption/g) ?? []).length).toBe(cards.length);
    expect(life).not.toContain("Turn left");
    expect(life).toMatch(/<button[^>]*role="switch"[^>]*aria-checked="false"[^>]*data-ring-zoom/);
    expect(life).toMatch(/data-photo-ring[^>]*tabindex="0"|tabindex="0"[^>]*data-photo-ring/);
    expect(life).toContain("arrow keys");
  });
});

describe("see-through header over the video", () => {
  it("is see-through on Home and the church pages, which open with a video", async () => {
    const pages = await readDist();
    for (const p of ["index.html", "espoo/index.html", "helsinki/index.html"]) {
      expect(pages.get(p)!, p).toMatch(/<header[^>]*data-overlay/);
    }
  });
  it("stays white on pages without a video", async () => {
    const pages = await readDist();
    for (const p of ["about/index.html", "giving/index.html", "contact/index.html"]) {
      expect(pages.get(p)!, p).not.toMatch(/<header[^>]*data-overlay/);
    }
  });
  it("puts the links in the middle, with the tagline beside the logo", async () => {
    const home = (await readDist()).get("index.html")!;
    const header = home.slice(home.indexOf("<header"), home.indexOf("</header>"));
    expect(header).toContain("data-header-links");
    expect(header).toContain("One family, two congregations");
    expect(header).toContain("in Espoo and Helsinki");
    const { readdirSync, readFileSync } = await import("node:fs");
    const css = readdirSync(`${DIST}/_astro`).filter((f) => f.endsWith(".css")).map((f) => readFileSync(`${DIST}/_astro/${f}`, "utf8")).join("");
    expect(css).toMatch(/\.header-links\[[^\]]+\]\{[^}]*justify-self:center/);
    expect(css).toMatch(/\.header\[[^\]]+\]\{[^}]*grid-template-columns:1fr auto 1fr/);
  });
});

describe("Espoo | Helsinki switch on Home", () => {
  it("does not bring back an earlier choice before the page shows", async () => {
    const home = (await readDist()).get("index.html")!;
    expect(home).not.toContain('localStorage.getItem("ucc-church")');
  });
});

describe("header text matches the body text", () => {
  it("uses the plain body style, not bold capitals, for the links, Menu and switch", async () => {
    const home = (await readDist()).get("index.html")!;
    const header = home.slice(home.indexOf("<header"), home.indexOf("</header>"));
    expect(header).not.toMatch(/class="[^"]*\bt-nav\b/);
    expect(header).toMatch(/<nav class="nav t-link/);
    expect(header).toMatch(/class="switch t-link/);
  });
});

describe("Our Churches on one metro line", () => {
  it("shows Espoo then Helsinki, each with three first-visit details and a visit link, joined by the metro line", async () => {
    const home = (await readDist()).get("index.html")!;
    const sec = home.slice(home.indexOf('id="churches"'), home.indexOf('id="about"'));
    expect(sec.indexOf('data-church="espoo"')).toBeGreaterThan(0);
    expect(sec.indexOf('data-church="espoo"')).toBeLessThan(sec.indexOf('data-church="helsinki"'));
    for (const slug of ["espoo", "helsinki"]) {
      const card = sec.slice(sec.indexOf(`data-church="${slug}"`), sec.indexOf("</article>", sec.indexOf(`data-church="${slug}"`)));
      expect((card.match(/<li/g) ?? []).length, slug).toBe(3);
      expect(card, slug).toContain(`href="/ucc-website/${slug}/"`);
    }
    expect(sec).toContain("leave your shoes at the door");
    expect(sec).toMatch(/class="[^"]*rail/);
    expect(sec).toContain("Matinkylä");
    expect(sec).toContain("Kamppi, downtown");
    expect(sec).toContain("About 20 minutes apart on the west metro");
    for (const station of ["Tapiola", "Keilaniemi", "Lauttasaari", "Ruoholahti"]) expect(sec).toContain(station);
    expect((sec.match(/class="[^"]*station/g) ?? []).length).toBe(8);
  });
  it("lines the two churches up row by row (shared subgrid rows), not by text length", async () => {
    await readDist();
    const { readdirSync, readFileSync } = await import("node:fs");
    const css = readdirSync(`${DIST}/_astro`).filter((f) => f.endsWith(".css")).map((f) => readFileSync(`${DIST}/_astro/${f}`, "utf8")).join("");
    expect(css).toMatch(/\.card\[[^\]]+\]\{[^}]*grid-template-rows:subgrid/);
  });
});
