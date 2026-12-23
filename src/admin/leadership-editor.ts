/** The Senior Pastor editor: the pastor's words, the verse, and everyone in the leadership tree, beside the real page. */
import { bioPath, initials } from "../lib/person";
import { split, type FieldProblem } from "./content";
import { firstName, type LeadershipDraft, type Person } from "./leadership";
import type { PhotoChoice } from "./photos";
import { startStage, type Spot } from "./stage";
import { studioTools, type Part as Tab } from "./studio";
import { button, h, pageData, startEditor, tool } from "./ui";

const data = pageData<{ draft: LeadershipDraft; version: number; live: boolean; changed: boolean; photos: PhotoChoice[]; coordinates: [string, string][] }>();
let draft = data.draft, problems: FieldProblem[] = [];

const TABS = {
  pastor: { name: "Pastor", icon: "person", about: "The photo and words at the top of the page." },
  people: { name: "People", icon: "people", about: "Everyone who leads or serves, level by level." },
  verse: { name: "Verse", icon: "quote", about: "The Bible verse on the dark band." },
} satisfies Record<string, Tab>;
type Part = keyof typeof TABS;
/** What is open: a person by id, or a level by its place. */
const at = { part: "pastor" as Part, person: "", level: -1 };
/** The person whose bio card is open on the page. */
let card = "";

type Place = { p: Person; l: number; k: number };
const all = (): Place[] => draft.levels.flatMap((x, l) => x.people.map((p, k) => ({ p, l, k })));
const place = (id: string) => all().find((x) => x.p.id === id);
const pastor = () => place(draft.pastor)!;
const path = ({ l, k }: Place) => `levels.${l}.people.${k}`;

const ed = startEditor<LeadershipDraft>({
  url: "/admin/api/content/leadership/",
  get: () => draft, set: (d) => { draft = d; },
  version: data.version, live: data.live, changed: data.changed, fresh: "This is what the site shows now.",
  render: () => render(),
  refresh: () => stage.refresh(),
  problems: (list) => {
    problems = list as FieldProblem[];
    const [a, l, b, k, key] = problems[0]?.field.split(".") ?? [];
    if (a !== "levels") { if (a) at.part = a === "verse" || a === "ref" ? "verse" : "pastor"; return; }
    const p = b === "people" ? draft.levels[Number(l)]!.people[Number(k)]! : null;
    if (p?.id === draft.pastor && (key === "name" || key === "photo")) at.part = "pastor";
    else { at.part = "people"; at.person = p?.id ?? ""; at.level = p ? -1 : Number(l); }
  },
  published: () => ({ text: "Published. Visitors see it now.", href: "/senior-pastor/" }),
});
const { form, touch, change, toast } = ed;

/* ---------- the page ---------- */
const one = (id: string) => `[data-person="${id}"]`;
const spotPerson = (el: HTMLElement) => openPerson(el.dataset.person!);
const SPOTS: Spot[] = [
  ["dialog.card", "Close this card", (el) => { card = ""; (el as HTMLDialogElement).close(); }],
  [".bio .portrait", "Change the photo", () => go("pastor")],
  [".bio h1", "Change the name", () => go("pastor", `${path(pastor())}.name`)],
  [".bio .line", "Change this line", () => go("pastor", "line")],
  [".bio .facts > div", "Change this fact", (el) => go("pastor", `facts.${[...el.parentElement!.children].indexOf(el)}.value`)],
  [".bio .write", "This opens the contact page", () => toast("This link opens the contact page. It follows the pastor’s name by itself.")],
  [".bio", "Change the story", () => go("pastor", "bio")],
  [".verse", "Change the verse", () => go("verse", "verse")],
  ["[data-person]", "Change this person", spotPerson],
  [".level", "Change this level", (el) => openLevel(Number(el.dataset.level), "label")],
  [".teams, .note", "Change the teams", (el) => openLevel(Number(el.closest(".tier")!.querySelector<HTMLElement>(".level")!.dataset.level), "teams")],
];
const stage = startStage(SPOTS, (d) => { settle(d); if (card) showCard(d); });
const page = (selector: string) => stage.doc()?.querySelector<HTMLElement>(selector) ?? null;
const dialogOf = (id: string, doc = stage.doc()) => {
  const key = doc?.querySelector<HTMLElement>(`${one(id)} [data-bio]`)?.dataset.bio;
  return key ? (doc!.getElementById(`bio-${key}`) as HTMLDialogElement | null) : null;
};
function showCard(doc = stage.doc()) { const d = dialogOf(card, doc); if (d && !d.open) d.showModal(); }
/** On the page beside the form; on a phone, where there is none, in a new tab (opened at once, or the browser blocks it). */
function seeCard(p: Person) {
  if (stage.doc()) { card = p.id; return showCard(); }
  const tab = window.open("", "_blank");
  void ed.save().then(() => { if (tab) tab.location.href = `/admin/preview${bioPath(p)}`; });
}
function closeCard() { if (card) { dialogOf(card)?.close(); card = ""; } }
/** What is being changed has a line around it on the page. */
function settle(doc = stage.doc()) {
  if (!doc) return;
  doc.querySelectorAll("[data-editing]").forEach((x) => x.removeAttribute("data-editing"));
  const what = at.part === "pastor" ? ".bio" : at.part === "verse" ? ".verse" : at.person ? one(at.person) : at.level >= 0 ? `.level[data-level="${at.level}"]` : "";
  if (what) doc.querySelector(what)?.setAttribute("data-editing", "");
}
function go(part: Part, field?: string) { if (part !== "people") closeCard(); at.part = part; render(); settle(); focusField(field); }
function openPerson(id: string, field = "") {
  if (card && card !== id) closeCard();
  at.person = id; at.level = -1;
  const x = place(id)!;
  go("people", `${path(x)}.${field || (id === draft.pastor ? "role" : "name")}`);
}
function openLevel(l: number, field: "label" | "teams") { closeCard(); at.person = ""; at.level = l; go("people", `levels.${l}.${field}`); }

/* ---------- the form ---------- */
const { error, thumb, text, photoBox, focusPick, changePhoto, draggable, drawPanel, focusField } = studioTools({ form, photos: data.photos, problems: () => problems, page, touch, render: () => render() });
const problem = (field: string) => (error(field) ? h("p", { class: "err" }, error(field)!) : null);
const newId = () => `p-${[...crypto.getRandomValues(new Uint8Array(8))].map((b) => "abcdefghijklmnopqrstuvwxyz234567"[b % 32]).join("")}`;

function pastorPart() {
  const x = pastor(), at = path(x), p = x.p;
  const name = text(p, "name", `${at}.name`, "Name", { max: 80, on: ".bio h1" });
  name.addEventListener("input", () => { const w = page(".bio .write"); if (w) w.firstChild!.textContent = `Write to ${firstName(p.name) || "us"} `; const t = page(`${one(p.id)} b`); if (t) t.textContent = p.name; });
  return [
    h("div", { class: "slide-edit portrait-edit" }, focusPick(p.photo, () => p.focus, (v) => { p.focus = v; }, () => page(".portrait img")),
      h("div", { class: "tools" }, changePhoto("Change photo", p.photo, (id) => { p.photo = id; p.focus = ""; })), h("small", {}, "Put the ring on the face, so it stays in view.")),
    problem(`${at}.photo`), problem("pastor"),
    name,
    text(draft, "line", "line", "Line under the name", { max: 120, on: ".bio .line" }),
    text(draft, "bio", "bio", "Story", { rows: 12, max: 6000, hint: "Leave an empty line to start a new paragraph." }),
    h("fieldset", { class: "facts-edit" }, h("legend", {}, "Short facts"),
      ...draft.facts.map((f, i) => h("div", { class: "fact-edit" },
        text(f, "label", `facts.${i}.label`, "Name", { max: 30, placeholder: "In Finland", on: `.bio .facts > div:nth-child(${i + 1}) dt` }),
        text(f, "value", `facts.${i}.value`, "Words", { max: 60, placeholder: "Since 2000", on: `.bio .facts > div:nth-child(${i + 1}) dd` }),
        button("×", () => change("Fact removed.", () => { draft.facts.splice(i, 1); }), "icon", { "aria-label": `Remove the fact: ${f.label || "new"}` }))),
      draft.facts.length < 3 ? h("div", {}, button("+ Add a fact", () => { draft.facts.push({ label: "", value: "" }); touch(); render(); focusField(`facts.${draft.facts.length - 1}.label`); }, "chip")) : null),
  ];
}

const versePart = () => [
  text(draft, "verse", "verse", "Words", { rows: 4, max: 400, on: ".verse p", put: (el, v) => { el.textContent = `“${v}”`; }, hint: "The quote marks are added for you. Empty both boxes to leave the dark band out." }),
  text(draft, "ref", "ref", "Where it is", { max: 80, placeholder: "1 Peter 5:2", on: ".verse cite" }),
];

/** Put someone before the person at `to`, in that person's level. */
function moveTo(from: number, to: number) {
  const a = all()[from]!, b = all()[to]!;
  draft.levels[a.l]!.people.splice(a.k, 1);
  draft.levels[b.l]!.people.splice(b.k, 0, a.p);
  touch(); render();
}
function toLevel(x: Place, l: number) {
  draft.levels[x.l]!.people.splice(x.k, 1);
  draft.levels[l]!.people.push(x.p);
  touch(); render(); document.getElementById("person-level")?.focus();
}
function step(x: Place, by: -1 | 1) {
  const list = draft.levels[x.l]!.people;
  list.splice(x.k + by, 0, ...list.splice(x.k, 1));
  touch(); render(); form.querySelector<HTMLElement>(by < 0 ? "[data-up]:not(:disabled), [data-down]" : "[data-down]:not(:disabled), [data-up]")?.focus();
}
function remove(x: Place) {
  const who = x.p.name.trim() || "New person", on = data.coordinates.filter(([id]) => id === x.p.id).map(([, m]) => m);
  if (on.length && !confirm(`${who} is shown as the coordinator on the ${on.join(" and ")} page. If you remove ${who}, that page shows no coordinator.\n\nRemove ${who}?`)) return;
  closeCard();
  change(`Removed ${who}.`, () => { draft.levels[x.l]!.people.splice(x.k, 1); at.person = ""; });
  settle();
}

const face = (p: Person) => { const t = thumb(p.photo); return h("i", { class: "face", "aria-hidden": "true" }, t ? h("img", { src: t.thumb, alt: "", ...(p.focus && { style: `object-position:${p.focus}` }) }) : initials(p.name)); };

function personForm(x: Place, label: HTMLElement, role: HTMLElement) {
  const { p } = x, here = path(x), isPastor = p.id === draft.pastor, on = data.coordinates.filter(([id]) => id === p.id).map(([, m]) => m);
  const list = draft.levels[x.l]!.people;
  const follow = (f: HTMLElement, fn: () => void) => { f.addEventListener("input", fn); return f; };
  const inCard = (selector: string, v: string) => { const el = dialogOf(p.id)?.querySelector(selector); if (el) el.textContent = v; };
  return h("div", { class: "step-body" },
    isPastor ? h("p", { class: "tip-box" }, "The name and photo are under ", button("Pastor", () => go("pastor", `${here}.name`)), ".")
      : h("div", { class: "face-edit" }, photoBox(p.name || "new person", p.photo, `${here}.photo`, (id) => { p.photo = id; p.focus = ""; if (!id) p.about = false; }, true, true),
        p.photo ? h("details", {}, h("summary", {}, "The face is cut off?"), focusPick(p.photo, () => p.focus, (v) => { p.focus = v; }, () => page(`${one(p.id)} img`)), h("small", {}, "Put the ring on the face.")) : null),
    problem(`${here}.photo`),
    isPastor ? null : follow(text(p, "name", `${here}.name`, "Name", { max: 80, on: `${one(p.id)} b` }), () => { label.textContent = p.name || "New person"; inCard("h3", p.name); }),
    follow(text(p, "role", `${here}.role`, "What they do", { max: 100, placeholder: "Youth Coordinator", on: `${one(p.id)} .role` }), () => { role.textContent = p.role; }),
    h("div", { class: "two" },
      isPastor ? null : h("div", { class: "field" }, h("label", { for: "person-level" }, "Level"),
        h("select", { id: "person-level", onchange: (e: Event) => toLevel(x, Number((e.target as HTMLSelectElement).value)) }, ...draft.levels.map((l, i) => h("option", { value: i, selected: i === x.l }, l.label || `Level ${i + 1}`)))),
      h("div", { class: "field" }, h("label", { for: "person-church" }, "Church"),
        h("select", { id: "person-church", onchange: (e: Event) => { p.church = (e.target as HTMLSelectElement).value as Person["church"]; touch(); } },
          ...([["", "Don’t say"], ["both", "Espoo and Helsinki"], ["espoo", "Espoo"], ["helsinki", "Helsinki"]] as const).map(([v, name]) => h("option", { value: v, selected: v === p.church }, name))))),
    text(p, "email", `${here}.email`, "Email", { max: 120, type: "email", hint: "Everyone can see it on the card. If it is empty, the card links to the church office." }),
    follow(text(p, "bio", `${here}.bio`, "Short bio", { rows: 6, max: 2000, hint: isPastor ? "For the card in the tree. The full story is under Pastor." : "If it is empty, the card says “A short bio is coming soon.”" }), () => { if (p.bio.trim()) inCard(".card-bio", p.bio); }),
    h("label", { class: "switch" }, h("input", { type: "checkbox", role: "switch", checked: p.about, disabled: !p.photo && !p.about, onchange: (e: Event) => { p.about = (e.target as HTMLInputElement).checked; touch(); } }),
      h("span", {}, h("b", {}, "Show on the About page too"), h("small", {}, p.photo ? "Under “Our leaders”." : "Add a photo first."))),
    on.length ? h("p", { class: "tip-box" }, `Also shown as the coordinator on the ${on.join(" and ")} page. A new name, photo or role shows there too.`) : null,
    h("div", { class: "tools tools--row" },
      tool("eye", "See the card", () => seeCard(p)),
      button("↑", () => step(x, -1), "icon", { disabled: x.k === 0, "aria-label": "Move up", "data-up": true }), button("↓", () => step(x, 1), "icon", { disabled: x.k === list.length - 1, "aria-label": "Move down", "data-down": true }),
      isPastor ? null : tool("bin", "Remove", () => remove(x))));
}

function level(l: LeadershipDraft["levels"][number], i: number, flat: Place[]) {
  const open = at.level === i, title = h("h3", {}, l.label || "New level");
  const label = text(l, "label", `levels.${i}.label`, "Name of this level", { max: 60, placeholder: "Staff", on: `.level[data-level="${i}"]` });
  label.addEventListener("input", () => { title.textContent = l.label || "New level"; });
  const teams = text(l, "teams", `levels.${i}.teams`, "Teams", { rows: 7, max: 1500, hint: "One on each line. It can be empty." });
  teams.addEventListener("input", () => { l.example = false; teams.parentElement?.querySelector("[data-example]")?.remove(); });
  const moveLevel = (to: number) => { draft.levels.splice(to, 0, ...draft.levels.splice(i, 1)); at.level = to; touch(); render(); };
  const count = split(l.teams, /\n/).length;
  return h("section", { class: "level-edit" },
    h("header", {}, title, count && !open ? h("small", {}, `${count} team${count === 1 ? "" : "s"}`) : null,
      button(open ? "Close" : "Edit level", () => { at.level = open ? -1 : i; at.person = ""; closeCard(); render(); settle(); form.querySelectorAll<HTMLElement>(".level-edit > header button")[i]?.focus(); }, "link", { "aria-expanded": String(open), "aria-label": `${open ? "Close" : "Edit level"}: ${l.label || "new level"}` })),
    open ? h("div", { class: "link-edit" }, label, teams,
      l.example ? h("p", { class: "tip-box", "data-example": true }, "These teams are examples, and the page says so. ", button("The list is right", () => { l.example = false; touch(); render(); })) : null,
      h("div", { class: "tools tools--row" },
        button("↑", () => moveLevel(i - 1), "icon", { disabled: i === 0, "aria-label": "Move this level up" }), button("↓", () => moveLevel(i + 1), "icon", { disabled: i === draft.levels.length - 1, "aria-label": "Move this level down" }),
        l.people.length ? h("small", {}, "To remove this level, move its people first.") : tool("bin", "Remove level", () => change(`Removed “${l.label || "New level"}”.`, () => { draft.levels.splice(i, 1); at.level = -1; })))) : null,
    l.people.length ? h("ol", { class: "steps steps--people" }, ...l.people.map((p) => {
      const n = flat.findIndex((x) => x.p === p), x = flat[n]!, isOpen = at.person === p.id;
      const name = h("span", {}, p.name || "New person"), role = h("small", {}, p.role);
      return h("li", { class: isOpen ? "is-open" : "", ...draggable("person", n, moveTo), ...((isOpen || p.id === draft.pastor) && { draggable: "false" }) },
        h("button", { type: "button", "aria-expanded": String(isOpen), "data-who": p.id, onclick: () => {
          closeCard(); at.person = isOpen ? "" : p.id; at.level = -1; render(); settle();
          if (!isOpen) stage.show(one(p.id));
          form.querySelector<HTMLElement>(`[data-who="${p.id}"]`)?.focus();
        } }, face(p), h("span", { class: "nt" }, name, role)),
        isOpen ? personForm(x, name, role) : null);
    })) : null,
    l.people.length < 30 ? h("div", {}, button("+ Add a person", () => {
      const p: Person = { id: newId(), name: "", role: "", church: "", photo: "", focus: "", email: "", bio: "", about: false };
      l.people.push(p); touch(); openPerson(p.id);
    }, "chip", { "aria-label": `Add a person to ${l.label || "this level"}` })) : null);
}

function peoplePart() {
  const flat = all();
  return [
    ...draft.levels.map((l, i) => level(l, i, flat)),
    draft.levels.length < 8 ? h("div", {}, button("+ Add a level", () => { draft.levels.push({ label: "", people: [], teams: "", example: false }); at.level = draft.levels.length - 1; at.person = ""; touch(); render(); focusField(`levels.${at.level}.label`); }, "btn btn--quiet")) : null,
    h("p", { class: "aside" }, "Drag a person to change the order or the level. A level with nobody in it does not show."),
  ];
}

function render() {
  drawPanel<Part>(TABS, at.part, (k) => { go(k); stage.show(k === "pastor" ? "#main" : k === "verse" ? ".verse" : "#leadership"); },
    at.part === "pastor" ? pastorPart() : at.part === "verse" ? versePart() : peoplePart(),
    ed.isLive() ? h("section", { class: "danger" }, button("Go back to what is on the site", () => void ed.act("discard", "Throw away the changes you have not published?"))) : null);
}
render();
ed.showState();
