/** The Senior Pastor editor: the pastor's words, the verse, and everyone in the leadership tree. */
import { bioPath, initials } from "../lib/person";
import { book, goBack, type Group, type Row } from "./book";
import type { FieldProblem } from "./content";
import type { LeadershipDraft, Person } from "./leadership";
import type { PhotoChoice } from "./photos";
import { startStage, type Spot } from "./stage";
import { button, h, pageData, startEditor } from "./ui";

const data = pageData<{ draft: LeadershipDraft; version: number; live: boolean; changed: boolean; photos: PhotoChoice[]; coordinates: [string, string][] }>();
let draft = data.draft, problems: FieldProblem[] = [];
/** The id of the person whose bio is open. */
let more = "";

type Place = { p: Person; l: number; k: number };
const all = (): Place[] => draft.levels.flatMap((x, l) => x.people.map((p, k) => ({ p, l, k })));
const path = ({ l, k }: Place) => `levels.${l}.people.${k}`;

const ed = startEditor<LeadershipDraft>({
  url: "/admin/api/content/leadership/",
  get: () => draft, set: (d) => { draft = d; },
  version: data.version, live: data.live, changed: data.changed, fresh: "Same as the site",
  render: () => render(),
  refresh: () => stage.refresh(),
  problems: (l) => { problems = l as FieldProblem[]; if (problems.length) stage.close(); },
  published: () => ({ text: "Published. Visitors see it now.", href: "/senior-pastor/" }),
});
const { form, touch, change, toast } = ed;
const { text, cell, select, row, photo, order, mover, table, section, add, note, draw, focusField, wrong } = book({ form, photos: data.photos, problems: () => problems, touch, render: () => render() });

/* ---------- the page ---------- */
const go = (field: string) => { stage.close(); focusField(field); };
const levelOf = (el: Element) => el.closest(".tier")!.querySelector<HTMLElement>(".level")!.dataset.level!;
const SPOTS: Spot[] = [
  [".bio .portrait", "Change the photo", () => go(`${path(boss())}.photo`)],
  [".bio h1", "Change the name", () => go(`${path(boss())}.name`)],
  [".bio .line", "Change this line", () => go("line")],
  [".bio .facts > div", "Change this fact", (el) => go(`facts.${[...el.parentElement!.children].indexOf(el)}.value`)],
  [".bio .write", "This opens the contact page", () => toast("This link opens the contact page. It follows the pastor’s name by itself.")],
  [".bio", "Change the story", () => go("bio")],
  [".verse", "Change the verse", () => go("verse")],
  ["[data-person]", "Change this person", (el) => { more = el.dataset.person!; stage.close(); render(); focusField(`${path(all().find((x) => x.p.id === more)!)}.role`); }],
  [".level", "Change this level", (el) => go(`levels.${el.dataset.level}.label`)],
  [".teams, .note", "Change the teams", (el) => go(`levels.${levelOf(el)}.teams`)],
];
const boss = () => all().find((x) => x.p.id === draft.pastor)!;
const stage = startStage(SPOTS, ed.save);

/* ---------- the sheet ---------- */
const newId = () => `p-${[...crypto.getRandomValues(new Uint8Array(8))].map((b) => "abcdefghijklmnopqrstuvwxyz234567"[b % 32]).join("")}`;
const CHURCHES = [["", "Not shown"], ["both", "Both"], ["espoo", "Espoo"], ["helsinki", "Helsinki"]] as const;
const leads = (p: Person) => data.coordinates.filter(([id]) => id === p.id).map(([, m]) => m).join(" and ");

/** Someone dropped on someone else takes the place before them, in that person's level. */
function dropOn(from: number, to: number) {
  const a = all()[from]!, b = all()[to]!;
  if (a.p.id === draft.pastor) { toast("The Senior Pastor stays at the top."); return; }
  draft.levels[a.l]!.people.splice(a.k, 1);
  draft.levels[b.l]!.people.splice(draft.levels[b.l]!.people.indexOf(b.p) + (a.l === b.l && from < to ? 1 : 0), 0, a.p);
  touch(); render();
}
function remove(x: Place) {
  const who = x.p.name.trim() || "New person", on = leads(x.p);
  if (on && !confirm(`${who} is shown as the coordinator on the ${on} page. If you remove ${who}, that page shows no coordinator.\n\nRemove ${who}?`)) return;
  change(`Removed ${who}.`, () => { draft.levels[x.l]!.people.splice(x.k, 1); });
}
/** The bio card as visitors see it, in a new tab (opened at once, or the browser blocks it). */
function seeCard(p: Person) {
  const tab = window.open("", "_blank");
  void ed.save().then(() => { if (tab) tab.location.href = `/admin/preview${bioPath(p)}`; });
}
const tick = (id: string, label: string, on: boolean, set: (v: boolean) => void, disabled = false, words = "") =>
  h("label", { class: "check" }, h("input", { type: "checkbox", id, "aria-label": label, checked: on, disabled, onchange: (e: Event) => { set((e.target as HTMLInputElement).checked); touch(); } }), words);

function person(x: Place, n: number): Row {
  const { p, l, k } = x, at = path(x), isBoss = p.id === draft.pastor, name = p.name || "New person", list = draft.levels[l]!.people, open = more === p.id, on = leads(p);
  return {
    drag: { n, move: dropOn },
    cells: ["⋮⋮",
      photo(name, p.photo, isBoss ? `${at}.face` : `${at}.photo`, (id) => { p.photo = id; if (!id) p.about = false; }, { round: true, empty: initials(p.name), focus: { get: () => p.focus, set: (v) => { p.focus = v; } } }),
      isBoss ? h("p", {}, name) : cell(p, "name", `${at}.name`, "Name", { max: 80, placeholder: "Name" }),
      cell(p, "role", `${at}.role`, `What ${name} does`, { max: 100, placeholder: "Youth Coordinator" }),
      select(`${at}.church`, `Church of ${name}`, p.church, CHURCHES, (v) => { p.church = v as Person["church"]; }),
      cell(p, "email", `${at}.email`, `Email of ${name}`, { max: 120, placeholder: "Church office" }),
      tick(`f-${at}.about`, `Show ${name} on the About page`, p.about, (v) => { p.about = v; }, !p.photo && !p.about),
      order(k, list.length, (_, to) => { list.splice(to, 0, ...list.splice(k, 1)); touch(); render(); }, name, undefined,
        button(open ? "Close" : p.bio ? "Bio" : "Add bio", () => { more = open ? "" : p.id; render(); if (!open) focusField(`${at}.bio`); }, "link", { id: `more-${p.id}`, "aria-expanded": String(open), "aria-label": `${open ? "Close" : "Bio, level and more"}: ${name}` }))],
    more: open ? h("div", {},
      text(p, "bio", `${at}.bio`, "Short bio", { rows: 3, max: 2000, hint: isBoss ? "For the card in the leadership list. The full story is above." : "Shown when someone clicks this person." }),
      isBoss ? null : row("Level", select(`${at}.level`, "Level", String(l), draft.levels.map((v, i) => [String(i), v.label || `Level ${i + 1}`] as const), (v) => { draft.levels[l]!.people.splice(k, 1); draft.levels[Number(v)]!.people.push(p); render(); })),
      on ? row("Coordinator", h("p", {}, `Also shown on the ${on} page. A new name, photo or role shows there too.`)) : null,
      h("div", { class: "acts last" }, button("See the card", () => seeCard(p), "link"), p.photo && !isBoss ? button("Remove photo", () => { p.photo = ""; p.focus = ""; p.about = false; touch(); render(); }, "link") : null, isBoss ? null : button("Remove this person", () => remove(x), "link"))) : null,
  };
}

function render() {
  const d = draft, b = boss(), flat = all(), at = path(b);
  const level = (l: LeadershipDraft["levels"][number], i: number): (Row | Group)[] => [
    { group: h("div", { class: "group-head" }, cell(l, "label", `levels.${i}.label`, `Name of level ${i + 1}`, { max: 60, placeholder: "Name of this level" }),
      order(i, d.levels.length, mover(d.levels), `the level ${l.label}`, l.people.length ? undefined : () => change(`Removed “${l.label || "New level"}”.`, () => { d.levels.splice(i, 1); }),
        l.people.length < 30 ? button("Add a person", () => { l.people.push({ id: newId(), name: "", role: "", church: "", photo: "", focus: "", email: "", bio: "", about: false }); touch(); render(); focusField(`levels.${i}.people.${l.people.length - 1}.name`); }, "link", { "aria-label": `Add a person to ${l.label || "this level"}` }) : undefined)) },
    ...flat.filter((x) => x.l === i).map((x) => person(x, flat.indexOf(x)))];
  draw([
    section("pastor", "Senior Pastor", wrong("pastor"),
      row("Photo", photo("the pastor", b.p.photo, `${at}.photo`, (id) => { b.p.photo = id; }, { tall: true, focus: { get: () => b.p.focus, set: (v) => { b.p.focus = v; } } })),
      text(b.p, "name", `${at}.name`, "Name", { max: 80 }), text(d, "line", "line", "Line under the name", { max: 120 }),
      text(d, "bio", "bio", "Story", { rows: 6, max: 6000, hint: "Leave an empty line to start a new paragraph." })),
    section("facts", "Short facts",
      table("facts", ["Name", "Words", ""], d.facts.map((f, i) => ({ cells: [cell(f, "label", `facts.${i}.label`, "Name of the fact", { max: 30, placeholder: "In Finland" }), cell(f, "value", `facts.${i}.value`, `Words for ${f.label}`, { max: 60, placeholder: "Since 2000" }),
        order(i, d.facts.length, mover(d.facts), f.label || "new fact", () => change("Fact removed.", () => { d.facts.splice(i, 1); }))] }))),
      d.facts.length < 3 ? add("Add a fact", () => { d.facts.push({ label: "", value: "" }); touch(); render(); focusField(`facts.${d.facts.length - 1}.label`); }) : null),
    section("verses", "Verse", text(d, "verse", "verse", "Words", { rows: 1, max: 400, hint: "The quote marks are added for you. Empty both rows to leave the verse out." }), text(d, "ref", "ref", "Where it is", { max: 80, placeholder: "1 Peter 5:2" })),
    section("people", "People", table("people", ["", "Photo", "Name", "What they do", "Church", "Email", "On About", ""], d.levels.flatMap(level)),
      d.levels.length < 8 ? add("Add a level", () => { d.levels.push({ label: "", people: [], teams: "", example: false }); touch(); render(); focusField(`levels.${d.levels.length - 1}.label`); }) : null),
    section("teams", "Teams", note("Shown under a level, such as Elders or Music team. One on each line."),
      ...d.levels.flatMap((l, i) => [
        text(l, "teams", `levels.${i}.teams`, l.label || `Level ${i + 1}`, { rows: 1, max: 1500, then: () => { l.example = false; document.getElementById(`example-${i}`)?.remove(); } }),
        l.example ? h("p", { class: "aside", id: `example-${i}` }, "These teams are examples, and the page says so. ", button("The list is right", () => { l.example = false; touch(); render(); })) : null]).filter((x) => x !== null)),
  ], goBack(ed));
}
render();
ed.showState();
