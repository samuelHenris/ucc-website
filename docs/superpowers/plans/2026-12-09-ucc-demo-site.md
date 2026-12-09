# UCC Demo Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A static demo of the new UCC website (Home, UCC Helsinki, UCC Espoo, About, Giving, Contact), built from the Figma design with real ucclife.fi content, deployed to `https://samuelhenris.github.io/ucc-website/` and hidden from search engines.

**Architecture:** Astro static site. Every word and data point lives in one typed content module validated by a zod schema at build time; pages are thin compositions of section components that read from it. GitHub Actions builds and deploys to GitHub Pages. Phase 2 (Cloudflare, D1, R2, admin) later swaps the content module for database reads with the same shape.

**Tech Stack:** Astro 7, TypeScript, zod 4, vitest 5, `@fontsource/cormorant-garamond`, `@fontsource/quattrocento-sans`, Astro `<Image>`, GitHub Actions + `actions/deploy-pages`.

**Spec:** `docs/superpowers/specs/2026-12-09-ucc-demo-site-design.md`

## Global Constraints

- Base URL: `site: "https://samuelhenris.github.io"`, `base: "/ucc-website"`. Every internal link and asset goes through `import.meta.env.BASE_URL` (helper `url()` in Task 1).
- Every page has `<meta name="robots" content="noindex, nofollow">`. No `robots.txt`.
- Header nav is **centred** on every page and breakpoint where it is shown.
- Colours (Figma "UCC Tokens"): navy `#314660`, navy-deep `#18222f`, slate `#597291`, mist `#e1e5ea`, soft `#c2cbd6`, ink `#4d4d4d`, white `#ffffff`.
- Type (Figma text styles; Figma letter spacing is in percent, so 14 means `0.14em`):
  Display/Hero Cormorant Garamond 500 88px / 1.05; Heading/Section Cormorant 500 44px / 1.2, `0.14em`, uppercase; Heading/Card Cormorant 500 34px / 1.1; Heading/Small Cormorant 600 26px / 1.2; Tagline Cormorant 600 italic 28px / 1.45; Body/Large Quattrocento Sans 400 21px / 1.75; Body/Regular Quattrocento Sans 400 17px / 1.7; Label/Button Quattrocento Sans 700 13px, `0.16em`, uppercase; Label/Nav 700 14px, `0.08em`, uppercase; Label/Eyebrow 700 12px, `0.22em`, uppercase; Brand/Wordmark Cormorant 500 22px, `0.14em`, uppercase.
- Fonts self-hosted via @fontsource; no request to Google Fonts.
- Only `@ucclife.fi` email addresses appear on the site; no personal phone numbers or personal email addresses.
- Placeholder content (`placeholder: true`) only for the tagline and the mission statement.
- No em dashes in site copy.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Content decisions from the ucclife.fi review (recorded in the spec in Task 3)

- No welcome video or public sermon videos exist (past sermons are password-protected; services are livestreamed via the digital bulletin `https://ucclife.fi/bulletin/`). The church pages keep the designed sections but fill them truthfully: **Welcome** shows a service photo with a play-style call to action "Watch the livestream on Sundays" linking to the bulletin; **This Sunday** shows the next service for that congregation (date computed at build time, time, place) with a "Watch live" button to the bulletin. `welcomeVideo` stays an optional YouTube id in the schema for when the church records one.
- Facts: Espoo service Sundays 10:30 at Espoo Christian School, Matinkartanontie 13 C, 02230 Espoo (10 min walk from Matinkylä metro; shoes off at the door; second floor). Helsinki service Sundays 16:00, Annankatu 7 (3rd floor), 00120 Helsinki (15 min walk from the central railway station). Senior Pastor Shaun Rossi (both); Executive Pastor Daniel Ottoson (`daniel@ucclife.fi`); Miriam Brown, Worship Leader and Helsinki Admin Coordinator (`miriam@ucclife.fi`). Giving: account "United Community Church Association Ry", IBAN `FI98 1112 3000 3403 87`, money collection permit RA/2024/1279; MobilePay details shown during services. History: launched 2007 in Leppävaara; downtown Helsinki congregation from 2009; Espoo congregations merged in 2019 ahead of the Matinkylä building. Instagram `https://www.instagram.com/uccfinland/`, Facebook `https://www.facebook.com/uccfinland/`.
- Events from the December 2026 calendar (see Task 3 for the list).

## Review Focus

1. **Events go stale.** A visitor on 21 Dec must not see 13 Dec as "upcoming". `upcomingEvents(events, today, n)` filters `date >= today`; when fewer than three remain, cards for the weekly recurring ministries fill the row. Test in Task 3.
2. **Base path.** Opening the demo under `/ucc-website/` must not produce a single 404. A build test asserts every internal `href`/`src` in `dist` starts with `/ucc-website/` and resolves to a file. Task 9.
3. **Real copy is longer than the design's sample text.** The Helsinki address, staff names and the mission must not overflow at 390 px. Visual check at 390 px with the longest strings, and `overflow-wrap: anywhere` on headings. Task 5 verification and Task 9.
4. **Menu with a keyboard.** Tab reaches the Menu button; Enter opens; focus moves into the overlay; Escape closes and returns focus to the button; page scroll is locked while open. Test in Task 4.
5. **Private details leaking.** No `gmail.com`, `om.org`, or Finnish mobile numbers (`04x`, `+358 4x`) anywhere in `dist`. Test in Task 9.

---

### Task 1: Project scaffold, base path, noindex layout, deployment

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `.gitignore`, `src/lib/url.ts`, `src/layouts/BaseLayout.astro`, `src/pages/index.astro` (temporary), `.github/workflows/deploy.yml`, `tests/build.test.ts`, `tests/helpers/dist.ts`

**Interfaces:**
- Produces: `url(path: string): string` (prefixes `import.meta.env.BASE_URL`, no double slashes; `url("/")` returns `/ucc-website/`). `BaseLayout` props `{ title: string; description?: string; headerVariant?: "home" | "page" }` with a default slot. `readDist(): Promise<Map<string, string>>` in `tests/helpers/dist.ts` returning page path to HTML for every `dist/**/*.html`. npm scripts `dev`, `build`, `test` (`vitest run`, which runs after `build`).

- [ ] **Step 1:** `npm create astro@latest` equivalent by hand (minimal template, TypeScript strict), install `vitest`, `zod`, the two @fontsource packages. Set `site`/`base` per Global Constraints and `trailingSlash: "always"`.
- [ ] **Step 2: Write the failing test** `tests/build.test.ts`:
  - `every page is noindex`: for each page in `readDist()`, HTML contains `<meta name="robots" content="noindex, nofollow">`.
  - `no robots.txt`: `dist/robots.txt` does not exist.
  - `url helper`: `url("/")` is `/ucc-website/`, `url("/about/")` is `/ucc-website/about/`, `url("about/")` is `/ucc-website/about/`.
- [ ] **Step 3:** Run `npm run build && npx vitest run tests/build.test.ts`. Expected: FAIL (no meta tag, no `url`).
- [ ] **Step 4:** Implement `url()` and `BaseLayout` (html `lang="en"`, charset, viewport, title `${title} | United Community Church`, robots meta, favicon set from `~/Documents/UCC/assets/` copied to `public/`).
- [ ] **Step 5:** Run the test. Expected: PASS.
- [ ] **Step 6:** Add `.github/workflows/deploy.yml`: on push to `main`, `actions/checkout@v4`, `actions/setup-node@v4` (node 24), `npm ci`, `npm run build`, `npm test`, `actions/upload-pages-artifact@v3` (path `dist`), `actions/deploy-pages@v4`; permissions `pages: write`, `id-token: write`.
- [ ] **Step 7:** Commit and push. Ask Samuel to set GitHub repo Settings, Pages, Source = "GitHub Actions". Verify `https://samuelhenris.github.io/ucc-website/` serves the temporary page.

### Task 2: Design tokens, fonts and the Button component

**Files:**
- Create: `src/styles/tokens.css`, `src/styles/global.css`, `src/components/Button.astro`, `tests/tokens.test.ts`
- Modify: `src/layouts/BaseLayout.astro` (import global styles)

**Interfaces:**
- Produces: CSS custom properties `--navy --navy-deep --slate --mist --soft --ink --white`; utility classes `.t-hero .t-section .t-card .t-small .t-tagline .t-body-lg .t-body .t-button .t-nav .t-eyebrow .t-wordmark` matching Global Constraints, with the hero and section sizes using `clamp()` down to the sizes in the Figma mobile frame (`3:249` hero title, `3:258` section title; read them with get_design_context). `Button.astro` props `{ href: string; variant: "solid" | "outline" | "solid-light" | "outline-light"; size?: "md" | "sm" }`; pill shape, Label/Button text.

- [ ] **Step 1: Write the failing test** `tests/tokens.test.ts`: reads `src/styles/tokens.css` and asserts each of the seven hex values in Global Constraints is assigned to its variable name.
- [ ] **Step 2:** Run it. Expected: FAIL (file missing).
- [ ] **Step 3:** Write `tokens.css`, `global.css` (fonts imported from @fontsource weights 500, 600, 600-italic for Cormorant and 400, 700 for Quattrocento; base body style Body/Regular in `--ink`; `h1,h2,h3 { overflow-wrap: anywhere }`; visible `:focus-visible` outline in `--slate`), and `Button.astro`. Compare the four button variants against Figma node `3:385` and `3:390` screenshots.
- [ ] **Step 4:** Run tests. Expected: PASS.
- [ ] **Step 5:** Commit.

### Task 3: Content schema and real content

**Files:**
- Create: `src/content/schema.ts`, `src/content/site.ts`, `src/content/media.ts`, `src/lib/events.ts`, `src/assets/photos/*` (copied from `~/Documents/UCC/ucc-app/assets/photos/`: `helsinki-service.jpg`, `espoo-service.jpg`, `youth.jpg`, `baptism.jpg`, `lifegroup.jpg`, `breakfast.jpg`, `study.jpg`, `candles.jpg`, `shaun.jpg`, `daniel.jpg`, `miriam.jpg`, `sean.jpg`), `tests/content.test.ts`, `tests/events.test.ts`
- Modify: `docs/superpowers/specs/2026-12-09-ucc-demo-site-design.md` (add the "Content decisions from the ucclife.fi review" from this plan under the Decisions section)

**Interfaces:**
- Produces: `SiteContent` type and `siteSchema` (zod) in `schema.ts`; `content: SiteContent` exported from `site.ts` (parsed through `siteSchema.parse` so the build fails on errors); `media: Record<MediaId, { src: ImageMetadata; alt: string }>` in `media.ts`; `upcomingEvents(events: Event[], today: Date, n: number): Event[]` and `nextSunday(today: Date): Date` in `events.ts`; `placeholderReport(c: SiteContent): string[]` (dotted paths of fields marked placeholder).
- Schema shape (fields as named here): `site { name, tagline: Placeholder<string>, subtitle, copyright, social { instagram, facebook }, bulletinUrl, nav[] {label, href}, footer[] {label, href} }`; `mission: Placeholder<{ statement, reference? }>`; `churches[] { slug: "espoo"|"helsinki", name, tagline, subtitle, about, cardText, heroImage: MediaId, cardImage: MediaId, welcomeImage: MediaId, welcomeVideo?: string, service { day, time, venue?, address, directions[] }, ministries[] { name, text, image: MediaId } }`; `about { story[], beliefs { intro, distinctives[], statementHeadings[] }, leadership[] { name, role, congregation?, image?: MediaId, email? }, visitors { points[] } }`; `pillars[] { title, text, icon }`; `events[] { name, date (ISO), start, end?, place, church: "espoo"|"helsinki"|"both" }`; `recurring[] { name, when, place }`; `giving { accountName, iban, permit, mobilePayNote, cashNote }`; `contact { emails[] {label, address}, form?: never }`. `Placeholder<T>` = `{ value: T; placeholder: boolean }`.
- Events (from ucclife.fi calendar, December 2026): Young Adults Christmas Party 9 Dec 18:00 to 21:00 UCC Offices; Youth Christmas Party 11 Dec 17:30 to 21:00 UCC Matinkylä; Ladies' Christmas Breakfast 12 Dec 09:00 to 11:00 UCC Offices; Combined Christmas Service 13 Dec UCC Matinkylä (both); Men's Breakfast 19 Dec 09:00 to 11:00 UCC Offices; Carols by Candlelight 20 Dec 16:00 to 17:30 UCC Helsinki; Carol Service in Kauniainen 23 Dec 18:00 to 19:15 Kauniainen Methodist Church. Recurring: Young Adults, Wednesdays 18:00; Friday Night Youth, Fridays 18:20; Mother & Child Club, Wednesdays 10:00 (Espoo); Newcomers' Meeting, last Sunday of the month after the Espoo service.

- [ ] **Step 1: Write the failing tests.**
  `tests/content.test.ts`: `content parses` (`siteSchema.parse(content)` does not throw); `only tagline and mission are placeholders` (`placeholderReport(content)` equals `["site.tagline", "mission"]`); `every MediaId exists` (all ids referenced in content are keys of `media`); `every image has alt text` (non-empty `alt`); `only ucclife.fi emails` (every address in `contact.emails` and `about.leadership` ends `@ucclife.fi`).
  `tests/events.test.ts`: `upcomingEvents([...dec events], new Date("2026-12-12"), 3)` returns Ladies' Christmas Breakfast, Combined Christmas Service, Men's Breakfast in that order; with `new Date("2026-12-24")` it returns `[]`; `nextSunday(new Date("2026-12-09"))` is 2026-12-13; `nextSunday` of a Sunday returns that same day.
- [ ] **Step 2:** Run. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement schema, media map (Astro image imports), content with the facts above (about texts written from the ucclife.fi history and beliefs pages in plain, short sentences; tagline and mission as clearly worded placeholders, e.g. mission "A family of congregations that exists to glorify God by proclaiming the gospel of Christ." marked `placeholder: true` until the pastor confirms), events helpers.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Update the spec's Decisions section; commit.

### Task 4: Header with centred nav, Menu overlay, Footer

**Files:**
- Create: `src/components/Header.astro`, `src/components/MenuOverlay.astro`, `src/scripts/menu.ts`, `src/components/Footer.astro`, `tests/menu.test.ts`
- Modify: `src/layouts/BaseLayout.astro` (render Header and Footer)

**Interfaces:**
- Consumes: `content.site.nav`, `content.site.footer`, `url()`.
- Produces: `initMenu(root: Document): void` in `menu.ts` (wires `[data-menu-open]`, `[data-menu-close]`, `#site-menu`).
- Layout: desktop header `--navy-deep`, height 78 px; `headerVariant: "page"` shows wordmark left, nav centred in the full header width (grid `1fr auto 1fr`); `"home"` shows the nav only, centred. Below 900 px: wordmark left, a "Menu" button right, nav links hidden. The Menu nav item and the mobile button both open the overlay: full-screen `--navy-deep`, links in Heading/Card style, close button top right.

- [ ] **Step 1: Write the failing test** `tests/menu.test.ts` (vitest `environment: "jsdom"` for this file; install `jsdom`): build a fixture DOM with a `[data-menu-open]` button, a hidden `#site-menu` containing two links and a `[data-menu-close]` button. Assert: click open sets `aria-expanded="true"`, removes `hidden`, focuses the first link, adds `menu-open` to `<html>` (scroll lock); `Escape` keydown closes, restores `hidden`, sets `aria-expanded="false"`, removes `menu-open`, returns focus to the open button; Tab from the last focusable element wraps to the first.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement `menu.ts` and the three components. Footer: wordmark, links from `content.site.footer` (Home, Beliefs, Visitors, Give, Contact), Instagram and Facebook links, copyright `© 2026 United Community Church Association ry`.
- [ ] **Step 4:** Run. Expected: PASS. `npm run build` passes.
- [ ] **Step 5:** Commit.

### Task 5: Home page

**Files:**
- Create: `src/components/sections/Hero.astro`, `Mission.astro`, `ChurchCards.astro`, `AboutPillars.astro`, `EventCards.astro`
- Modify: `src/pages/index.astro`

**Interfaces:**
- Consumes: `content`, `media`, `upcomingEvents`, `Button`, `url()`.
- Produces: `Hero` props `{ eyebrow?: string; title: string; tagline: string; subtitle: string; buttons: { label: string; href: string; variant: ButtonVariant }[]; image: MediaId; mediaHeight?: "tall" | "medium" }` (photo with navy overlay `rgba(49,70,96,.82)`); `EventCards` props `{ events: Event[]; title?: string }` (reused in Task 6).
- Sections and order per spec: Hero (wordmark eyebrow, "United Community Church", tagline, rule, subtitle, buttons UCC Espoo solid-light / UCC Helsinki outline-light), Mission, Our Churches (two cards, photo, "Sundays 10:30, Matinkylä" style line, button "Visit UCC Espoo"/"Visit UCC Helsinki"), About (title, text, three pillars from `content.pillars`, button to `/about/`), Upcoming Events (`upcomingEvents(content.events, buildDate, 3)`, recurring fill), Footer.

- [ ] **Step 1:** Add to `tests/build.test.ts`: `home has the designed sections in order` (the `id`s `hero, mission, churches, about, events` appear in that order in `dist/index.html`); `home buttons link to church pages` (`/ucc-website/espoo/` and `/ucc-website/helsinki/` hrefs present).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Compare each section with Figma nodes `2:10`, `12:21`, `2:21`, `2:40`, `2:58` (desktop) and `3:247` to `3:292` (mobile).
- [ ] **Step 4:** Run tests. Expected: PASS.
- [ ] **Step 5: Visual check.** `npm run dev`; headless Chromium screenshots at 1440 and 390 wide; compare with Figma screenshots of `1:4` frames; fix spacing until they match. Confirm no horizontal scroll at 390 px.
- [ ] **Step 6:** Commit.

### Task 6: Church pages (Helsinki, Espoo)

**Files:**
- Create: `src/pages/[church].astro` (`getStaticPaths` from `content.churches`), `src/components/sections/PageHero.astro`, `ChurchAbout.astro`, `Welcome.astro`, `ThisSunday.astro`, `Ministries.astro`

**Interfaces:**
- Consumes: `content.churches`, `media`, `nextSunday`, `upcomingEvents`, `EventCards`, `Button`.
- Hero buttons About, Welcome, Sermons, Ministries link to `#about`, `#welcome`, `#this-sunday`, `#ministries`. Welcome and This Sunday follow "Content decisions" above; if `welcomeVideo` is set, `Welcome` renders a click-to-load YouTube embed (thumbnail `https://i.ytimg.com/vi/<id>/hqdefault.jpg`, iframe on click, `youtube-nocookie.com`). Events filtered to that church or `both`.

- [ ] **Step 1:** Add to `tests/build.test.ts`: `church pages exist` (`/espoo/` and `/helsinki/` built); `church page sections` (ids `about, welcome, this-sunday, ministries, events` in order); `service facts shown` (Espoo page contains `10:30` and `Matinkartanontie 13 C`; Helsinki contains `16:00` and `Annankatu 7`); `no YouTube iframe without a video id` (no `<iframe` in either page while `welcomeVideo` is unset).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement; compare with Figma `3:45` and `3:122`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Visual check at 1440 and 390 (no mobile Figma for these: follow the Home mobile patterns: single column, 20 px side padding, cards full width).
- [ ] **Step 6:** Commit.

### Task 7: About page

**Files:**
- Create: `src/pages/about.astro`, `src/components/sections/SectionTabs.astro`, `Leadership.astro`

**Interfaces:**
- Consumes: `content.about`, `media`, `PageHero`.
- Page title "About", subtitle "Who we are and what we believe"; tabs Our Story, Beliefs, Leadership, Visitors linking to `#story`, `#beliefs`, `#leadership`, `#visitors`; sections alternate white and `--mist` backgrounds as in Figma `3:199`. Beliefs: intro, distinctives list, statement headings. Leadership: cards with photo (initials circle when no photo), name, role. Visitors: what to expect, per congregation.

- [ ] **Step 1:** Add tests: `about sections` (ids in order `story, beliefs, leadership, visitors`); `leadership names` (Shaun Rossi, Daniel Ottoson, Miriam Brown present).
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement; compare with Figma `3:199`.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Visual check at 1440 and 390; commit.

### Task 8: Giving and Contact pages

**Files:**
- Create: `src/pages/giving.astro`, `src/pages/contact.astro`, `src/components/sections/InfoBlocks.astro`

**Interfaces:**
- Consumes: `content.giving`, `content.contact`, `content.churches`, `PageHero`.
- Giving: short hero ("Giving", "Thank you for supporting the work of UCC"), three ways (in the service, MobilePay during the service, bank transfer) and the bank details block with IBAN, account name and permit number; IBAN shown in large, letter-spaced text with a "Copy IBAN" button (`navigator.clipboard`, falls back to selecting the text). Contact: both congregations (address, service time, directions, "Open in Google Maps" link `https://www.google.com/maps/search/?api=1&query=<encoded address>`), email addresses, social links. No contact form (spec non-goal).

- [ ] **Step 1:** Add tests: `giving shows IBAN` (`FI98 1112 3000 3403 87` and `RA/2024/1279` in `/giving/`); `contact shows both addresses and only ucclife.fi emails`.
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Visual check; commit.

### Task 9: Whole-site checks, final visual pass, deploy

**Files:**
- Create: `tests/site.test.ts`

- [ ] **Step 1: Write the tests** in `tests/site.test.ts` over `readDist()`:
  - `internal links resolve`: every `href`/`src` starting with `/` begins with `/ucc-website/` and maps to a file in `dist` (strip `#fragment`; `/x/` maps to `x/index.html`); every `#fragment` link on a page matches an `id` on the target page.
  - `images have alt`: every `<img>` has a non-empty `alt`.
  - `no private details`: no page matches `/gmail\.com|om\.org|(\+358\s?4\d|\b04\d)[\d\s]{6,}/`.
  - `no Google Fonts`: no page references `fonts.googleapis.com`.
  - `no em dashes`: no page text contains `—`.
- [ ] **Step 2:** Run `npm run build && npm test`. Fix any failures in the owning component.
- [ ] **Step 3: Final visual pass.** Screenshots of all six pages at 1440 and 390; compare with Figma; check the menu open state on mobile; check that Lighthouse (Chromium headless) performance and accessibility are at least 90 on Home at mobile size.
- [ ] **Step 4:** Commit, push to `main`, wait for the Actions deploy, and verify the live URL: all six pages load, no 404s in the browser console, `noindex` present in the served HTML.
- [ ] **Step 5:** Print `placeholderReport(content)` output for Samuel (what the pastor still needs to send: tagline, mission wording).
