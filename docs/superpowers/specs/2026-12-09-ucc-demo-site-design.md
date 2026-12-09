# UCC website: demo site (phase 1) design

Date: 2026-12-09. Status: approved by Samuel, 2026-12-09.

## Intent

United Community Church (UCC; English-speaking; congregations in Espoo and Helsinki) wants a new website to replace ucclife.fi. The pastor dislikes the current site's look, which Samuel puts down to WordPress. Leadership wants the site to be beautiful and visible to people.

Phase 1, this document, is a **demo**: a working, good-looking site built from the Figma design, hosted on GitHub Pages, for the pastor and leadership to approve. After approval, Samuel creates a Cloudflare account with a UCC email and moves the site there (phase 2), adding a staff content-management admin, a database, media storage, SEO and the real domain.

The demo must be built so that phase 2 extends it rather than replaces it.

## Goals

- Implement the Figma design (file "UCC Website Design", key `AiZzqhC5hk93PNWPZIUUt7`) faithfully: Home, UCC Helsinki, UCC Espoo, About.
- Responsive: desktop and mobile for every page.
- All site text and data in one content file, so placeholders (tagline, mission, about texts, ministries, events, sermons) can be swapped quickly when the church sends wording, and so phase 2 can move the same content into a database.
- Fast, accessible, and real-looking: real UCC photos and logo instead of grey placeholder boxes wherever a real asset exists.
- Deployed automatically to GitHub Pages on every push to `main`.

## Non-goals (phase 1)

- No admin, login, database or media storage. Samuel edits content in the repo.
- No SEO work: no sitemap, structured data, Search Console or redirects. These come with phase 2 on the real domain.
- No forms (contact, prayer requests, giving), analytics or Finnish translation.
- Sermon archive, bulletin and announcements pages.

## Anti-goals (a failure even if it works)

- **Google indexing the demo.** Placeholder text must not appear in search results, and a github.io copy must not compete with ucclife.fi. Every page carries `<meta name="robots" content="noindex, nofollow">`. Do not add a `robots.txt` that disallows crawling: that would stop Google from seeing the noindex tag.
- **A demo that looks unfinished.** Dead links, grey boxes and "[Placeholder]" labels undermine the pitch. Placeholder wording stays (the church has not supplied it), but it reads as plausible text, and visible bracketed notes such as "[Tagline]" become clean placeholder sentences marked as such in the content file, not on the page.
- **A throwaway.** Hard-coding text in components, or a structure phase 2 cannot reuse.

## Constraints and decisions made with Samuel

- **Nav centred** in the header on every page (the Figma file shows it left on Home and right on the church pages; Samuel wants it in the middle).
- Hosting now: GitHub Pages, from a repo Samuel is creating. Later: Cloudflare (Workers, D1, R2), like the Agricola (ATS) site.
- Stack: **Astro**, static output (approach A, chosen by Samuel).
- SEO is done in code in phase 2, not with a plugin.
- Old media is deleted from storage when replaced: a phase 2 requirement, noted here so the content model keeps one record per media item.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **A. Astro, components + one content file, GitHub Pages** | A little setup; becomes the real site in phase 2 by switching the content source from a file to D1 | **Chosen** |
| B. Plain HTML/CSS (like the earlier `ucc-landing.html`) | Fastest first page; header/footer repeated on every page; rebuilt for phase 2 | Rejected: throwaway |
| C. Cloudflare with admin from day one | The end goal, but weeks before leadership sees anything; needs the UCC Cloudflare account first | Rejected for now: it is phase 2 |

## The design

### Pages and sections

From the Figma file. Section order as designed.

- **Home** (`/`): Header; Hero (UCC wordmark, title "United Community Church", tagline, rule, subtitle "English-Speaking Church Serving the Cities of Espoo and Helsinki", buttons UCC Espoo and UCC Helsinki); Mission (eyebrow "OUR MISSION", rule, italic statement, optional verse reference; wording pending from the pastor); Our Churches (two cards: photo, title, text, button); About (title, text, three pillars with icons, button); Upcoming Events (three cards); Footer.
- **UCC Helsinki** (`/helsinki/`) and **UCC Espoo** (`/espoo/`): same template. Header; Hero (title, tagline, subtitle, buttons About, Welcome, Sermons, Ministries that jump to the sections below); About; Welcome video (YouTube); This Sunday (latest sermon card with Watch button); Ministries (three tiles); Upcoming Events; Footer.
- **About** (`/about/`): Header; page title "About" and subtitle "Who we are and what we believe"; tab buttons Our Story, Beliefs, Leadership, Visitors that jump to sections; the sections; Footer. The design has a Visitors tab but no Visitors section. *My call:* add a Visitors section in the same style (what to expect on a Sunday: service times, places, language, children), because a tab that goes nowhere breaks the demo.

### Header and navigation

- Desktop: the text wordmark "UNITED COMMUNITY CHURCH" on the left (as in the Figma church and About pages), nav centred (Espoo, Helsinki, Giving, Menu). *My call:* the wordmark stays on the left so the centred nav has a counterweight; on Home, where the design puts the wordmark in the hero, the header shows the nav only, centred.
- Mobile: logo left, a Menu button right that opens a full-screen menu. *My call:* four nav items do not fit at 390 px next to the logo without cramping; the Figma mobile header squeezes them to 11 px text.
- Menu (desktop and mobile) opens an overlay listing all destinations: Home, Espoo, Helsinki, About (Our Story, Beliefs, Leadership, Visitors), Giving, Contact.
- Footer as designed (wordmark, links, copyright), with the link list from the decisions below.

### Content file

One typed file, `src/content/site.ts`, validated with a schema (zod) at build time so a missing or misspelled field fails the build instead of shipping a broken page. Shape (indicative):

- `site`: name, tagline, subtitle, copyright, nav, footer links
- `mission`: statement, reference
- `churches[]`: slug (`espoo`, `helsinki`), name, tagline, subtitle, about text, card text, card photo, hero photo, welcome video (YouTube id), ministries[], service time and address
- `sermons[]`: church, date, speaker, title, thumbnail, YouTube id
- `events[]`: church or both, date, name, time, place
- `about`: story, beliefs, leadership (people: name, role, photo)
- `media[]`: id, file, alt text (every image referenced by id, so phase 2 can track and delete replaced media)

Each item that is placeholder wording carries `placeholder: true`, so a build report can list what the church still needs to supply.

### Visual system

- Colours, type and spacing from the Figma "Design System" page and its "UCC Tokens" variables, as CSS custom properties. Fonts are Cormorant Garamond (headings) and Quattrocento Sans (body), as in the earlier landing page. *My call:* self-host the fonts rather than load them from Google, for speed and privacy.
- Logo: `~/Documents/UCC/assets/logo-blue*.png` / white variants and the favicon set already generated there.
- Photos: real UCC photos from `~/Documents/UCC/ucc-app/assets/photos/` (Helsinki and Espoo services, youth, baptism, life group, breakfast, study). Hero: a photo with the dark navy overlay the design describes. Resized and served as modern formats through Astro's image pipeline.
- YouTube: a lightweight click-to-load embed (thumbnail first, player on click), for page speed and so no YouTube cookies are set before a visitor chooses to play.

### Hosting and deployment

- GitHub Actions builds the site and deploys to GitHub Pages on push to `main`.
- Repo: `github.com/samuelHenris/ucc-website` (Samuel's account). It is a project site, so the demo lives at `https://samuelhenris.github.io/ucc-website/`: set Astro `site` to `https://samuelhenris.github.io` and `base` to `/ucc-website`, and build every internal link and asset path through `base` (phase 2 on the real domain sets `base` back to `/`).
- `noindex, nofollow` on every page (see anti-goals).

### Quality checks

- Build fails on content schema errors.
- A link check over the built site: no broken internal links or missing images.
- Accessibility: semantic headings, alt text from the content file, keyboard-usable menu with focus handling and Escape to close, visible focus states, text contrast at WCAG AA.
- Visual check against Figma at 1440 px and 390 px for every page.

### Path to phase 2 (not built now)

Astro moves to Cloudflare Workers; the content file becomes D1 tables with the same shape; images move to R2 with one row per media item, so replacing an image deletes the old object; a staff admin edits it all. SEO, Search Console, redirects from old ucclife.fi URLs, and the UCC domain are added then.

## Decisions on open items (Samuel, 2026-12-09)

1. **Real content.** Use real facts from the current ucclife.fi: service times, addresses, staff names and roles, the current about text, beliefs, and upcoming events. Placeholder wording only where the pastor still has to write it: the tagline and the mission statement (both marked `placeholder: true`).
2. **Pages beyond the design.** Add simple **Giving** (`/giving/`) and **Contact** (`/contact/`) pages in the same visual style, with real details from ucclife.fi. **Visitors** is a section of the About page. **Bulletin** and **Announcements** are removed from the footer and menu (they move to the planned app).
3. Footer links therefore: Home, Beliefs (About#beliefs), Visitors (About#visitors), Give, Contact.
4. **Content decisions from the ucclife.fi review (2026-12-09).** No welcome video or public sermon videos exist (past sermons are password-protected; services are livestreamed through the digital bulletin, ucclife.fi/bulletin/). The church pages keep the designed sections but fill them truthfully: Welcome shows a photo and a "Watch the livestream on Sundays" link; This Sunday shows the next service (date, time, place) with a "Watch live" button. `welcomeVideo` stays optional for when the church records one. Staff on today's site list personal Gmail addresses and phone numbers; the demo shows names and roles but only @ucclife.fi addresses (the senior pastor's external address is also left out).

## Left to the builder

Component breakdown, exact file layout, breakpoints between 390 and 1440 px, image sizes, and test tooling, within the constraints above.
