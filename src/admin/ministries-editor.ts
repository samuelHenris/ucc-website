/** The Ministries editor: the list of all ministries, and a sheet for each one (#youth). */
import { book, goBack, type Row } from "./book";
import type { FieldProblem } from "./content";
import { slugFor, type MinistriesDraft, type MinistryDraft } from "./ministries";
import type { PhotoChoice } from "./photos";
import { startStage, type Spot } from "./stage";
import { button, h, pageData, startEditor } from "./ui";

const data = pageData<{ draft: MinistriesDraft; version: number; live: boolean; changed: boolean; photos: PhotoChoice[]; fixed: string[]; people: [string, string][]; shown: Record<string, string[]>; circles: { label: string; when: string; photo: string }[] }>();
let draft = data.draft, problems: FieldProblem[] = [];
/** The ministry whose sheet is open, by its address; "" for the list. */
let open = location.hash.slice(1);
const fixed = new Set(data.fixed);
const now = () => draft.items.find((m) => m.slug === open);
const nameOf = (m: MinistryDraft) => m.name.trim() || "New ministry";

const ed = startEditor<MinistriesDraft>({
  url: "/admin/api/content/ministries/",
  get: () => draft, set: (d) => { draft = d; },
  version: data.version, live: data.live, changed: data.changed, fresh: "Same as the site",
  render: () => render(),
  refresh: () => stage.refresh(),
  problems: (l) => {
    problems = l as FieldProblem[];
    if (!problems.length) return;
    stage.close();
    // Stay on this sheet when something is missing here; otherwise open the first one that needs something.
    const n = problems.map((p) => /^items\.(\d+)\./.exec(p.field)?.[1]).filter((x) => x !== undefined).map((x) => draft.items[Number(x)]!);
    if (n.length && !n.some((m) => m.slug === open)) show(n[0]!.slug, false);
    else if (!n.length) show("", false);
  },
  published: () => { for (const m of draft.items) fixed.add(m.slug); const m = now(); return { text: "Published. Visitors see it now.", href: m?.on ? `/ministries/${m.slug}/` : "/ministries/" }; },
});
const { form, touch, change, toast } = ed;
const { text, cell, select, row, photo, order, mover, table, section, add, note, draw, focusField, wrong } = book({ form, photos: data.photos, problems: () => problems, touch, render: () => render() });

/* ---------- from the list to a sheet and back ---------- */
const title = document.querySelector<HTMLElement>(".edit-top h1")!;
const back = h("a", { class: "back", href: "#", onclick: (e: Event) => { e.preventDefault(); stage.close(); show(""); } }, "All ministries");
title.before(back);
function show(slug: string, draws = true) {
  if (slug !== open) history.pushState(null, "", slug ? `#${slug}` : location.pathname);
  open = slug;
  if (draws) { render(); scrollTo({ top: 0, behavior: "instant" }); }
}
window.addEventListener("popstate", () => { stage.close(); open = location.hash.slice(1); render(); });

/* ---------- the page ---------- */
const go = (field: string) => { const i = draft.items.indexOf(now()!); stage.close(); focusField(`items.${i}.${field}`); };
const nth = (el: Element) => [...el.parentElement!.children].indexOf(el);
const listed = () => draft.items.filter((m) => m.on);
const SPOTS: Spot[] = [
  ["#all li", "Change this ministry", (el) => { const m = listed()[nth(el)]!; stage.close(); show(m.slug); }],
  ["#others li", "See this ministry", (el) => { show(listed().filter((m) => m.slug !== open)[nth(el)]!.slug); void ed.save().then(() => stage.refresh()); }],
  [".photo-hero h1", "Change the name", () => (now() ? go("name") : toast("The top of this page can’t be changed yet."))],
  [".photo-hero .line", "Change this line", () => (now() ? go("line") : toast("The top of this page can’t be changed yet."))],
  [".photo-hero", "Change the photo", () => (now() ? go("photo") : toast("The top of this page can’t be changed yet."))],
  ["#about .sh", "Change this line", () => go("aboutLine")],
  ["#about .lead", "Change this sentence", () => go("lead")],
  ["#about .btn", "Change the button", () => go("button.label")],
  ["#about .facts > div", "Change this fact", (el) => go(`facts.${nth(el)}.value`)],
  ["#about .coord", "Change the coordinator", () => go("coordinator")],
  ["#about .words", "Change the text", () => go("about")],
  ["#events", "Events are in the calendar", () => toast("Events are changed in the calendar.", { label: "Open the calendar", href: "/admin/calendar/" })],
];
const stage = startStage(SPOTS, ed.save);
const stageEl = document.querySelector<HTMLElement>("[data-stage]")!;

/* ---------- the list ---------- */
const FOR = [["both", "Both churches"], ["espoo", "Espoo"], ["helsinki", "Helsinki"]] as const;
const CONTACT = "/contact/#write";
const taken = (but?: MinistryDraft) => [...draft.items.filter((m) => m !== but).map((m) => m.slug), ...fixed];
function start(from: { label: string; when: string; photo: string } = { label: "", when: "", photo: "" }) {
  const m: MinistryDraft = {
    slug: slugFor(from.label, taken()), on: true, name: from.label, church: "both", photo: from.photo, focus: "", when: from.when, short: "", line: "", aboutLine: "", lead: "", about: "",
    facts: [{ label: "When", value: from.when, note: "" }, { label: "Where", value: "", note: "" }, { label: "Who", value: "", note: "" }], button: { label: "Get in touch", href: CONTACT }, coordinator: "", example: false,
  };
  draft.items.push(m); touch(); show(m.slug); focusField(`items.${draft.items.length - 1}.name`);
}
const onSite = (m: MinistryDraft, i: number, words = "") => h("label", { class: "check" }, h("input", { type: "checkbox", id: `f-items.${i}.on`, "aria-label": `Show ${nameOf(m)} on the site`, checked: m.on, onchange: (e: Event) => { m.on = (e.target as HTMLInputElement).checked; touch(); render(); } }), words);
function remove(m: MinistryDraft) {
  if (now() === m) show("", false);
  change(`Removed ${nameOf(m)}.`, () => { draft.items.splice(draft.items.indexOf(m), 1); });
}

function list(): Node[] {
  const d = draft, move = mover(d.items), waiting = data.circles.filter((c) => !d.items.some((m) => m.name.trim().toLowerCase() === c.label.trim().toLowerCase()));
  return [section("items", "All ministries",
    note("Each one has its own page. Click a name to change it; drag a row to change the order visitors see."),
    wrong("items"),
    table("items", ["", "Photo", "Name", "When", "For", "On the site", ""], d.items.map((m, i): Row => {
      const see = () => show(m.slug), p = data.photos.find((x) => x.id === m.photo);
      return { cls: m.on ? "" : "gone", drag: { n: i, move }, cells: [String(i + 1),
        h("div", { class: "photo round" }, h("button", { type: "button", class: "pic", onclick: see, tabindex: "-1", "aria-hidden": "true" }, p ? h("img", { src: p.thumb, alt: "" }) : h("span", {}, "None"))),
        h("div", {}, h("p", {}, button(nameOf(m), see, "link open-it")), m.example ? h("small", { class: "tag" }, "Example words") : null),
        h("p", {}, m.when), h("p", {}, FOR.find(([k]) => k === m.church)![1]), onSite(m, i),
        order(i, d.items.length, move, nameOf(m), undefined, button("Open", see, "link", { "aria-label": `Open ${nameOf(m)}` }))] };
    })),
    d.items.length < 40 ? add("Add a ministry", () => start()) : null,
    waiting.length ? row("On Home, without a page", h("div", { class: "picks" }, ...waiting.map((c) => button(`Make a page for ${c.label}`, () => start(c), "link")))) : null)];
}

/* ---------- one ministry ---------- */
function sheet(m: MinistryDraft): Node[] {
  const i = draft.items.indexOf(m), at = `items.${i}`, name = nameOf(m), known = [[CONTACT, "The contact form"], ["https://ucclife.churchcenter.com/people/forms/205370", "The prayer request form"]] as const;
  // Writing in one of the example texts makes them the church's own.
  const own = { then: () => { if (m.example) { m.example = false; document.getElementById("example")?.remove(); } } };
  const link = known.some(([to]) => to === m.button.href), places = Object.entries(data.shown).filter(([, s]) => s.includes(m.slug)).map(([k]) => k);
  const SHEETS: Record<string, string> = { Home: "/admin/home/", Espoo: "/admin/church/espoo/", Helsinki: "/admin/church/helsinki/" };
  const rename = () => {
    title.textContent = nameOf(m);
    if (fixed.has(m.slug)) return;
    m.slug = open = slugFor(m.name, taken(m)); history.replaceState(null, "", `#${open}`);
  };
  return [
    m.example ? h("p", { class: "aside", id: "example" }, "Some of these words are examples, not yet confirmed by the church. ", button("The words are right", () => { m.example = false; touch(); render(); })) : null,
    section("opening", "Opening",
      text(m, "name", `${at}.name`, "Name", { max: 60, then: rename }),
      row("Photo", photo(name, m.photo, `${at}.photo`, (id) => { m.photo = id; }, { focus: { get: () => m.focus, set: (v) => { m.focus = v; } } })),
      text(m, "line", `${at}.line`, "Line on the photo", { max: 120, ...own }),
      row("Who is it for?", select(`${at}.church`, "Who is it for?", m.church, FOR, (v) => { m.church = v as MinistryDraft["church"]; }))),
    section("lists", "In the lists", note("Under its name on the Ministries page and on the church pages."),
      text(m, "when", `${at}.when`, "When", { max: 60, placeholder: "Fridays" }), text(m, "short", `${at}.short`, "In one sentence", { max: 160, ...own })),
    section("about", "About",
      text(m, "aboutLine", `${at}.aboutLine`, "Short line", { max: 80, ...own }), text(m, "lead", `${at}.lead`, "Opening sentence", { max: 400, ...own }),
      text(m, "about", `${at}.about`, "Text", { rows: 4, max: 4000, hint: "Leave an empty line to start a new paragraph.", ...own })),
    section("facts", "Facts",
      table("facts", ["Name", "Words", "A little more", ""], m.facts.map((f, k) => ({ cells: [
        cell(f, "label", `${at}.facts.${k}.label`, "Name of the fact", { max: 20, placeholder: "Where" }), cell(f, "value", `${at}.facts.${k}.value`, `Words for ${f.label}`, { max: 80, placeholder: "The church office" }), cell(f, "note", `${at}.facts.${k}.note`, `A little more about ${f.label}`, { max: 120 }),
        order(k, m.facts.length, mover(m.facts), f.label || "new fact", m.facts.length > 2 ? () => change("Fact removed.", () => { m.facts.splice(k, 1); }) : undefined)] }))),
      wrong(`${at}.facts`),
      m.facts.some((f) => /(Espoo|Helsinki),? \d\d:\d\d/.test(f.note)) ? note("The service times here follow the Espoo and Helsinki sheets by themselves.") : null,
      m.facts.length < 5 ? add("Add a fact", () => { m.facts.push({ label: "", value: "", note: "" }); touch(); render(); focusField(`${at}.facts.${m.facts.length - 1}.label`); }) : null),
    section("contact", "Contact",
      row("Coordinator", select(`${at}.coordinator`, "Coordinator", m.coordinator, [["", "Nobody"], ...data.people, ...(m.coordinator && !data.people.some(([id]) => id === m.coordinator) ? [[m.coordinator, "Someone no longer in the list"] as const] : [])], (v) => { m.coordinator = v; }),
        h("small", {}, "Their name, photo and role come from the ", h("a", { href: "/admin/senior-pastor/#part-people" }, "Senior Pastor sheet"), ".")),
      text(m.button, "label", `${at}.button.label`, "Words on the button", { max: 40 }),
      row("The button opens", select(`${at}.button.to`, "The button opens", link ? m.button.href : "", [...known, ["", "Another web address"]], (v) => { m.button.href = v || "https://"; render(); if (!v) focusField(`${at}.button.href`); })),
      link ? null : text(m.button, "href", `${at}.button.href`, "Web address", { max: 400, placeholder: "https://" })),
    section("site", "On the site",
      row("Show it", onSite(m, i, "Visitors can see this ministry"), m.on ? null : h("small", {}, "Its page, its place on the church pages and the link on Home are gone until you tick this again and publish.")),
      row("Also shows on", h("p", {}, places.length ? `${places.join(", ")}.` : "Only the Ministries page."), h("small", {}, "To add or remove it there: ", ...Object.entries(SHEETS).filter(([k]) => k === "Home" || m.church === "both" || SHEETS[k]!.includes(m.church)).flatMap(([k, to], n) => [n ? ", " : "", h("a", { href: to }, k)]), "."))),
    h("p", { class: "danger" }, button("Remove this ministry", () => remove(m))),
  ].filter((x) => x !== null);
}

function render() {
  const m = now();
  if (!m) open = "";
  title.textContent = m ? nameOf(m) : "Ministries";
  back.hidden = !m;
  stageEl.dataset.stage = m ? `/admin/preview/ministry/${draft.items.indexOf(m)}/` : "/admin/preview/ministries/";
  draw(m ? sheet(m) : list(), m ? null : goBack(ed));
}
render();
ed.showState();
