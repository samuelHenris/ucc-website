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
    const pos = idOrder(html, ["hero", "mission", "churches", "ministries", "events"]);
    expect(pos.every((p) => p >= 0), String(pos)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });

  it("has four buttons in the hero, no tagline, and the mission right below instead of the Sunday strip", async () => {
    const html = (await readDist()).get("index.html")!;
    const hero = html.slice(html.indexOf('id="hero"'), html.indexOf('id="mission"'));
    expect(hero).not.toContain("forming disciples in community");
    expect(hero).not.toContain("One family, two congregations");
    expect((hero.match(/class="btn /g) ?? []).length).toBe(4);
    expect(hero).toContain(">Visit</span>");
    for (const label of ["Watch live", "Give", "Senior Pastor"]) expect(hero, label).toContain(`>${label}</a>`);
    // On phones: one wide "Plan your visit" button and only Watch live as a quiet link under it (Give, Senior Pastor stay in the menu).
    expect(hero).toContain(">Plan your visit</span>");
    const links = hero.slice(hero.indexOf('class="phone-links"'), hero.indexOf("</nav>", hero.indexOf('class="phone-links"')));
    expect((links.match(/<a /g) ?? []).length).toBe(1);
    expect(links).toContain(">Watch live</a>");
    expect(hero).toContain('href="/ucc-website/senior-pastor/"');
    // The slideshow's controls sit at the bottom instead of the scroll cue.
    expect(hero).toMatch(/data-slides-pause/);
    expect(html).not.toContain('id="sunday"');
  });
});

describe("home page looks (2, 3, 4)", () => {
  it("shows ten ministries as round icons over a photo", async () => {
    const html = (await readDist()).get("index.html")!;
    const band = html.slice(html.indexOf('id="ministries"'), html.indexOf('id="events"'));
    expect((band.match(/class="circle/g) ?? []).length).toBe(10);
    for (const label of ["Children", "Youth", "Prayer", "Outreach &amp; Missions"]) expect(band, label).toContain(label);
    expect(band).toMatch(/--bg: url\(/);
  });
  it("frosted circles with a verse; a photo and 'when' fade into seven of them on hover", async () => {
    const html = (await readDist()).get("index.html")!;
    const band = html.slice(html.indexOf('id="ministries"'), html.indexOf('id="events"'));
    expect(band).toContain("1 Corinthians 12:27");
    expect((band.match(/<img [^>]*src="[^"]*\.webp"/g) ?? []).length).toBe(7);
    expect((band.match(/class="circle circle--plain/g) ?? []).length).toBe(3);
    expect(band).toMatch(/<a class="tile" href="\/ucc-website\/ministries\/youth\/"[^>]*aria-label="Youth: Fridays"/);
    expect(band).toContain('class="when"');
  });
  it("shows the calendar with dates and an All Events button", async () => {
    const html = (await readDist()).get("index.html")!;
    const cal = html.slice(html.indexOf('id="events"'), html.indexOf("</main>") > 0 ? html.indexOf("</main>") : undefined);
    expect(cal).toContain(">Calendar</h2>");
    expect(cal).toMatch(/class="date"/);
    expect(cal).toContain("All Events");
    expect(html).not.toContain('id="life"');
  });
  it("sets the mission centred on white with the cross between fine lines", async () => {
    const html = (await readDist()).get("index.html")!;
    const mission = html.slice(html.indexOf('id="mission"'), html.indexOf('id="churches"'));
    expect(mission).not.toContain("section--mist");
    expect(mission).not.toContain('class="watermark');
    expect(mission).toContain('class="mark');
    expect(mission).toContain("mark-blue.png");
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
      const pos = idOrder(pages.get(page) ?? "", ["about", "visit", "this-sunday", "ministries", "events"]);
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

  it("opens like the other pages and has each part: quiet links, facts, first visit steps, live band, round ministries", async () => {
    const pages = await readDist();
    for (const [page, town] of [["espoo/index.html", "Espoo"], ["helsinki/index.html", "Helsinki"]]) {
      const html = pages.get(page) ?? "";
      expect(html, page).toContain('class="photo-hero');
      expect(html, page).toMatch(new RegExp(`<h1[^>]*>UCC ${town}<`));
      expect(html, page).toContain('aria-label="On this page"');
      expect(html, page).toContain("Getting here");
      expect(html, page).toContain("Your first visit");
      expect(html, page).toContain("Join us live");
      expect(html, page).toContain(`Through the week in ${town}.`);
      expect(html, page).not.toContain('class="btn btn--solid-light');
    }
  });

  it("embeds no YouTube player while no welcome video is set", async () => {
    const pages = await readDist();
    for (const page of ["espoo/index.html", "helsinki/index.html"]) expect(pages.get(page) ?? "").not.toContain("<iframe");
  });
});

describe("about page", () => {
  it("has the about sections in order", async () => {
    const html = (await readDist()).get("about/index.html") ?? "";
    const pos = idOrder(html, ["mission", "distinctives", "beliefs", "story", "leadership", "visitors"]);
    expect(pos.every((p) => p >= 0), String(pos)).toBe(true);
    expect([...pos].sort((a, b) => a - b)).toEqual(pos);
  });

  it("names the leadership team", async () => {
    const html = (await readDist()).get("about/index.html") ?? "";
    const leaders = html.slice(html.indexOf('id="leadership"'), html.indexOf('id="visitors"'));
    for (const name of ["Shaun Rossi", "Daniel Ottoson"]) expect(leaders).toContain(name);
    for (const name of ["Miriam Brown", "Sean de Villiers"]) expect(leaders).not.toContain(name);
    expect(leaders).toContain('href="/ucc-website/senior-pastor/"');
    expect(leaders).toContain('href="/ucc-website/senior-pastor/#bio-daniel-ottoson"');
    expect(leaders).not.toContain('class="plus"');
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

  it("the switch links go straight to the church pages, on every page", async () => {
    for (const [page, html] of await readDist()) {
      const sw = html.slice(html.indexOf("data-church-switch"), html.indexOf("</div>", html.indexOf("data-church-switch")));
      expect(sw, page).not.toContain("data-home");
      expect(sw, page).toMatch(/href="\/ucc-website\/espoo\/"[^>]*aria-current="(true|false)"/);
    }
    const espoo = (await readDist()).get("espoo/index.html")!;
    const sw = espoo.slice(espoo.indexOf("data-church-switch"));
    expect(sw).toMatch(/href="\/ucc-website\/espoo\/"[^>]*aria-current="true"/);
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
  it("Espoo and Helsinki open on a photo of the neighbourhood (no video), credited at the foot as its licence asks", async () => {
    const pages = await readDist();
    for (const [page, author] of [["espoo/index.html", "Markus Säynevirta"], ["helsinki/index.html", "kallerna"]]) {
      const html = pages.get(page) ?? "";
      expect(html, page).not.toMatch(/<video/);
      expect(html, page).toContain(`by ${author}`);
      expect(html, page).toContain('rel="license"');
    }
  });
});

describe("Home opens on a slideshow", () => {
  it("fades through four photos, title set low, with pause and progress bars and no video", async () => {
    const home = (await readDist()).get("index.html")!;
    const hero = home.slice(home.indexOf('id="hero"'), home.indexOf('id="mission"'));
    expect(hero).toMatch(/class="hero hero--full hero--low"/);
    expect((hero.match(/class="slide( is-on)?"/g) ?? []).length).toBe(4);
    expect(hero).toMatch(/baptism-day/);
    expect(hero).toMatch(/worship-courtyard/);
    expect((hero.match(/data-slide-to=/g) ?? []).length).toBe(4);
    expect(hero).toMatch(/<button[^>]*data-slides-pause/);
    expect(hero).not.toContain("<video");
    expect(hero).not.toMatch(/<button[^>]*data-hero-pause/);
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


  it("Espoo and Helsinki each have their own hero photo", async () => {
    const pages = await readDist();
    const bg = (p: string) => (pages.get(p) ?? "").match(/<img[^>]*class="bg"[^>]*src="([^"]+)"/)?.[1] ?? (pages.get(p) ?? "").match(/<img[^>]*src="([^"]+)"[^>]*class="bg"/)?.[1];
    const files = [bg("espoo/index.html"), bg("helsinki/index.html")];
    expect(files.every(Boolean), String(files)).toBe(true);
    expect(new Set(files).size, String(files)).toBe(2);
  });

  it("Home calendar lists the coming events; church pages list their own, with add-to-calendar links", async () => {
    const pages = await readDist();
    const html = pages.get("index.html")!;
    const cal = html.slice(html.indexOf('id="events"'), html.indexOf("</section>", html.indexOf('id="events"')));
    expect(cal).toContain("Youth Christmas Party");
    expect(cal).toContain("Carols by Candlelight");
    const espoo = pages.get("espoo/index.html")!;
    const block = espoo.slice(espoo.indexOf('id="events"'), espoo.indexOf("</section>", espoo.indexOf('id="events"')));
    expect(block).toContain("What is coming up in Espoo.");
    expect(block).toContain('href="data:text/calendar');
    expect(block).toContain("Every week");
    const helsinki = pages.get("helsinki/index.html")!;
    expect(helsinki.slice(helsinki.indexOf('id="events"'))).not.toContain("Youth Christmas Party");
  });
});

describe("about page (short, editorial)", () => {
  const about = async () => (await readDist()).get("about/index.html") ?? "";

  it("opens on Our church with the headline beside it, and the full mission statement on About and Home", async () => {
    const pages = await readDist();
    const words = "forming disciples in community, on mission to extend God";
    expect(pages.get("about/index.html")).toContain(words);
    // On Home the three mission words sit in highlight spans, so compare the text without tags.
    expect(pages.get("index.html")!.replace(/<[^>]+>/g, "")).toContain(words);
    const home = pages.get("index.html")!;
    for (const key of ["Christ", "community", "creation"]) expect(home, key).toContain(`<span class="key"`);
    expect((home.match(/<span class="key[^"]*"[^>]*>(Christ|community|creation)<\/span>/g) ?? []).length).toBe(3);
    const html = await about();
    expect(html).toMatch(/<h1[^>]*>Our church</);
    expect(html.slice(html.indexOf('id="top"'), html.indexOf('id="mission"'))).toContain("A church for every nation");
  });

  it("keeps beliefs to one line each and links to the full statement of faith", async () => {
    const html = await about();
    const beliefs = html.slice(html.indexOf('id="beliefs"'), html.indexOf('id="story"'));
    expect(beliefs).toContain('href="/ucc-website/beliefs/"');
    expect(beliefs).not.toContain("Deuteronomy 6:4");
    expect((beliefs.match(/<li/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });

  it("tells the history from 2007 to 2019", async () => {
    const html = await about();
    const story = html.slice(html.indexOf('id="story"'), html.indexOf('id="leadership"'));
    for (const y of ["2007", "2008", "2009", "2013", "2019"]) expect(story, y).toContain(y);
  });

  it("gives every photo a description", async () => {
    const imgs = (await about()).match(/<img[^>]*>/g) ?? [];
    expect(imgs.length).toBeGreaterThan(6);
    for (const img of imgs) expect(img).toMatch(/alt="[^"]+"/);
  });
});

describe("statement of faith page", () => {
  it("lists all nine articles, each with Bible references", async () => {
    const html = (await readDist()).get("beliefs/index.html") ?? "";
    for (const t of ["God", "The Father", "The Son", "The Holy Spirit", "Humanity", "Salvation", "The Scriptures", "The Church", "The Future"]) expect(html, t).toContain(`>${t}</h2>`);
    expect((html.match(/class="refs/g) ?? []).length).toBe(9);
    expect(html).toContain("Deuteronomy 6:4");
  });

  it("is linked from the menu and footer", async () => {
    const home = (await readDist()).get("index.html") ?? "";
    expect(home).toContain('href="/ucc-website/beliefs/"');
  });
});


describe("see-through header over the video", () => {
  it("is see-through on Home and the church pages, which open with a video", async () => {
    const pages = await readDist();
    for (const p of ["index.html", "espoo/index.html", "helsinki/index.html"]) {
      expect(pages.get(p)!, p).toMatch(/<header[^>]*data-overlay/);
    }
  });
  it("is see-through on every other page too, over its dark title band", async () => {
    const pages = await readDist();
    for (const p of ["about/index.html", "giving/index.html", "contact/index.html", "beliefs/index.html"]) {
      expect(pages.get(p)!, p).toMatch(/<header[^>]*data-overlay/);
    }
  });
  it("puts the links in the middle, with no tagline beside the logo", async () => {
    const home = (await readDist()).get("index.html")!;
    const header = home.slice(home.indexOf("<header"), home.indexOf("</header>"));
    expect(header).toContain("data-header-links");
    expect(header).not.toContain("One family, two congregations");
    expect(header).not.toContain("in Espoo and Helsinki");
    const { readdirSync, readFileSync } = await import("node:fs");
    const css = readdirSync(`${DIST}/_astro`).filter((f) => f.endsWith(".css")).map((f) => readFileSync(`${DIST}/_astro/${f}`, "utf8")).join("");
    expect(css).toMatch(/\.header-links\[[^\]]+\]\{[^}]*justify-self:center/);
    expect(css).toMatch(/\.header\[[^\]]+\]\{[^}]*grid-template-columns:1fr auto 1fr/);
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

describe("Our Churches", () => {
  it("shows Espoo then Helsinki, each with a round photo, two first-visit details and a visit link, and no metro line", async () => {
    const home = (await readDist()).get("index.html")!;
    const sec = home.slice(home.indexOf('id="churches"'), home.indexOf('id="about"'));
    expect(sec.indexOf('data-church="espoo"')).toBeGreaterThan(0);
    expect(sec.indexOf('data-church="espoo"')).toBeLessThan(sec.indexOf('data-church="helsinki"'));
    for (const slug of ["espoo", "helsinki"]) {
      const card = sec.slice(sec.indexOf(`data-church="${slug}"`), sec.indexOf("</article>", sec.indexOf(`data-church="${slug}"`)));
      expect((card.match(/<li/g) ?? []).length, slug).toBe(2);
      expect(card, slug).toContain(`href="/ucc-website/${slug}/"`);
    }
    expect(sec).toContain("Sunday school for children from age 3");
    expect(sec).not.toMatch(/class="[^"]*rail/);
    expect(sec).not.toMatch(/class="[^"]*station/);
    expect(sec).not.toContain("About 20 minutes apart on the west metro");
    expect((sec.match(/class="[^"]*card-photo/g) ?? []).length).toBe(2);
  });
  it("lines the two churches up row by row (shared subgrid rows), not by text length", async () => {
    await readDist();
    const { readdirSync, readFileSync } = await import("node:fs");
    const css = readdirSync(`${DIST}/_astro`).filter((f) => f.endsWith(".css")).map((f) => readFileSync(`${DIST}/_astro/${f}`, "utf8")).join("");
    expect(css).toMatch(/\.card\[[^\]]+\]\{[^}]*grid-template-rows:subgrid/);
  });
});

describe("announcements, bulletin and ministry pages", () => {
  it("Announcements lists the notices with a church filter and the two Sunday services", async () => {
    const html = (await readDist()).get("announcements/index.html") ?? "";
    expect(html).toContain("photo-hero");
    expect(html).toContain("data-filter");
    expect(html).toContain("Friday Night Youth");
    expect(html).toMatch(/UCC Espoo · 10:30/);
    expect(html).toMatch(/UCC Helsinki · 16:00/);
    expect(html).toContain('href="/ucc-website/ministries/youth/"');
  });

  it("the bulletin has the order of worship with song words, the sermon, notices and prayer, and past weeks", async () => {
    const pages = await readDist();
    const html = pages.get("bulletin/index.html") ?? "";
    for (const t of ["Order of worship", "Life Group questions", "All announcements", "Send a prayer request", "Past bulletins", "Watch live"]) expect(html, t).toContain(t);
    expect(html).toMatch(/<details[^>]*>[\s\S]*?O come, all ye faithful/);
    expect(html).toContain('href="/ucc-website/bulletin/2026-12-06/"');
    // A week with two services has the Espoo / Helsinki switch.
    expect(pages.get("bulletin/2026-12-06/index.html") ?? "").toContain('data-pick="helsinki"');
  });

  it("every ministry has a page, and the church pages link to them", async () => {
    const pages = await readDist();
    const { ministries } = await import("../src/content/ministries");
    for (const m of ministries) {
      const html = pages.get(`ministries/${m.slug}/index.html`) ?? "";
      expect(html, m.slug).toContain(`<h1`);
      expect(html, m.slug).toContain("Other ministries");
    }
    expect(pages.get("ministries/index.html") ?? "").toContain("All ministries");
    expect(pages.get("espoo/index.html") ?? "").toContain('href="/ucc-website/ministries/mother-child/"');
    expect(pages.get("helsinki/index.html") ?? "").toContain('href="/ucc-website/ministries/men/"');
  });

  it("the Join us live buttons go to the livestream and to the bulletin on this site", async () => {
    const html = (await readDist()).get("espoo/index.html") ?? "";
    expect(html).toContain('href="/ucc-website/bulletin/"');
    expect(html).toContain('href="https://ucclife.fi/bulletin/"');
  });

  it("Join us live only offers Watch live during the service, and says the time once before it", async () => {
    const pages = await readDist();
    for (const [page, time] of [["espoo/index.html", "10:30"], ["helsinki/index.html", "16:00"]] as const) {
      const html = pages.get(page) ?? "";
      const band = html.slice(html.indexOf('id="this-sunday"'), html.indexOf('id="ministries"'));
      expect(band, page).toMatch(/data-state="(before|live|over)"/);
      const [from, to] = ["from", "to"].map((k) => Number(new RegExp(`data-${k}="(\\d+)"`).exec(band)?.[1]));
      expect(to! - from!, page).toBe(135 * 60_000);
      expect(band, page).toMatch(/at-live[^>]*>Watch live</);
      expect(band, page).toMatch(/at-over[^>]*>(Watch again|Previous sermons)</);
      expect(band.match(new RegExp(`at-before[^<]*<`, "g"))!.join("").split(time).length - 1, page).toBe(1);
      expect(band, page).not.toContain('class="play"');
    }
  });
});

describe("membership", () => {
  it("has its own page, linked from the menu", async () => {
    const pages = await readDist();
    const html = pages.get("membership/index.html") ?? "";
    expect(html).toContain("Membership Class");
    expect(html).toContain("does not automatically mean you become a member");
    expect(pages.get("index.html") ?? "").toContain('href="/ucc-website/membership/"');
  });
});

describe("bulletin song reader", () => {
  it("songs open full screen in large type, with text size, next and previous", async () => {
    const html = (await readDist()).get("bulletin/index.html") ?? "";
    expect(html).toContain("data-reader");
    expect(html).toMatch(/<details[^>]*data-song/);
    for (const t of ['data-r-size="1"', 'data-r-size="-1"', 'data-r-go="1"', "Screen stays on"]) expect(html, t).toContain(t);
  });
});

describe("bulletin welcome card", () => {
  it("this Sunday's bulletin welcomes visitors under Watch live, with the visitor card and a fold-away chip", async () => {
    const pages = await readDist();
    const html = pages.get("bulletin/index.html") ?? "";
    const top = html.slice(html.indexOf(">Watch live</a>"), html.indexOf("data-tabs"));
    expect(top).toContain("First time at UCC?");
    expect(top).toContain('href="https://ucclife.churchcenter.com/people/forms/205354"');
    expect(top).toContain("data-welcome-hide");
    expect(top).toContain("New here? Say hello");
    // No made-up welcome team: until real names are given, the staff show, and as staff.
    expect(top).toMatch(/Daniel, Miriam and Shaun\s*<br[^>]*>\s*from the church staff/);
    expect(top).not.toContain("welcome team");
    // Past bulletins are an archive: no welcome card there.
    expect(pages.get("bulletin/2026-12-06/index.html") ?? "").not.toContain("First time at UCC?");
  });
});

describe("senior pastor page", () => {
  it("shows Shaun's photo and bio, then the leadership tree from Senior Pastor down to Serving", async () => {
    const html = (await readDist()).get("senior-pastor/index.html") ?? "";
    expect(html).toMatch(/<h1[^>]*>Shaun Rossi</);
    expect(html).toContain("Shaun moved to Finland in 2000");
    expect(html).toContain("Doctor of Ministry (DMin)");
    // school names are left out of Shaun's bio on request
    const bio = html.slice(html.indexOf('class="bio"'), html.indexOf('id="leadership"'));
    for (const school of ["Tampere", "Agricola", "Gateway", "Cambridge"]) expect(bio).not.toContain(school);
    const levels = [...html.matchAll(/<h2 class="level"[^>]*>([^<]+)</g)].map((m) => m[1]);
    expect(levels).toEqual(["Senior Pastor", "Executive Pastor", "Staff", "Serving"]);
    // Sean serves; he is not listed with the staff
    const staff = html.slice(html.indexOf(">Staff<"), html.indexOf(">Serving<"));
    expect(staff).not.toContain("Sean de Villiers");
    expect(html.slice(html.indexOf(">Serving<"))).toContain("Sean de Villiers");
    expect(html).toContain("These teams are examples");
  });

  it("opens a bio card for every person in the tree", async () => {
    const html = (await readDist()).get("senior-pastor/index.html") ?? "";
    const buttons = [...html.matchAll(/data-bio="([a-z-]+)"/g)].map((m) => m[1]);
    expect(buttons.length).toBe(7);
    for (const id of buttons) expect(html, id).toContain(`<dialog class="card" autofocus id="bio-${id}"`);
    expect(html).toContain("Sean worked with OM on the Doulos Ship");
    expect(html).not.toContain("University of Wales");
    expect(html).toContain("A short bio is coming soon.");
  });
});

describe("ministry coordinators", () => {
  it("shows the coordinator on youth, music and outreach, linking to their bio card", async () => {
    const pages = await readDist();
    const cases: [string, string, string][] = [
      ["ministries/youth/index.html", "Oliver Salonen", "oliver-salonen"],
      ["ministries/music/index.html", "Miriam Brown", "miriam-brown"],
      ["ministries/outreach/index.html", "Valtteri Kärkkäinen", "valtteri-karkkainen"],
    ];
    const pastor = pages.get("senior-pastor/index.html") ?? "";
    for (const [page, name, id] of cases) {
      const html = pages.get(page) ?? "";
      expect(html, page).toContain(`href="/ucc-website/senior-pastor/#bio-${id}"`);
      expect(html, page).toMatch(new RegExp(`<b[^>]*>${name}</b>`));
      expect(pastor, id).toContain(`id="bio-${id}"`);
    }
    expect(pages.get("ministries/women/index.html")).not.toContain('class="coord"');
  });
});

describe("links that lead on", () => {
  it("have no typed arrows anywhere on the public pages", async () => {
    for (const [page, html] of await readDist()) expect(html.replace(/<(script|style)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, "").match(/.{0,40}[←-↙].{0,10}/)?.[0], page).toBeUndefined();
  });
});
