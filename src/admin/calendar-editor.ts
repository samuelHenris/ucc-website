/** The calendar as a wall calendar: click a day to add an event, click an event to change it, drag it to another day. */
import { pickUpcoming } from "../lib/event-strip";
import { book, goBack } from "./book";
import type { CalendarDraft, FieldProblem } from "./content";
import { linksPart } from "./links-editor";
import type { PhotoChoice } from "./photos";
import { seeButtons, seeIt } from "./see-it";
import { button, h, icon, pageData, problemBox, startEditor, textField, whoFor } from "./ui";

type Ev = CalendarDraft["events"][number];
const data = pageData<{ draft: CalendarDraft; version: number; live: boolean; changed: boolean; today: string; pictures: string[]; ministries: { slug: string; name: string }[]; photos: PhotoChoice[]; first: string[]; pages: [string, string][]; files: string[] }>();
let draft = data.draft, problems: FieldProblem[] = [];
let open: Ev | null = null;
/** The end of the address of an event's page: it stays when the name changes. */
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (n) => (n % 36).toString(36)).join("");
for (const e of draft.events) if (!e.id && !data.first.includes(e.name)) e.id = newId();
/** The month shown: year and month (0 = January). */
let [year, month] = [Number(data.today.slice(0, 4)), Number(data.today.slice(5, 7)) - 1];

const ed = startEditor<CalendarDraft>({
  url: "/admin/api/content/calendar/",
  get: () => draft, set: (d) => { draft = d; open = null; },
  version: data.version, live: data.live, changed: data.changed, fresh: "Same as the site",
  render: () => render(),
  problems: (l) => { problems = l as FieldProblem[]; if (problems[0]) { open = draft.events[Number(problems[0].field.split(".")[0])] ?? null; if (open) showMonth(open.date); } },
  published: () => ({ text: "Published. Visitors see it now.", href: "/#events" }),
});
const { form, touch, change } = ed;
seeButtons("/admin/preview/home/#events", ed.save);

const WHERE = { both: "Both churches", espoo: "Espoo", helsinki: "Helsinki" } as const;
const dated = (iso: string) => /^\d{4}-\d{2}-\d{2}$/.test(iso);
const iso = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).toISOString().slice(0, 10);
const say = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
const byTime = (a: Ev, b: Ev) => (a.date + a.start).localeCompare(b.date + b.start);
function showMonth(date: string) { if (dated(date)) [year, month] = [Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1]; }

/** Close the open event; one that was never filled in goes away again. */
function close() {
  const e = open;
  open = null;
  if (e && !e.name.trim() && !e.place.trim() && !e.start && !e.text.trim() && !e.about.trim() && !e.image && !e.links.length) { draft.events.splice(draft.events.indexOf(e), 1); touch(); }
}
function select(e: Ev | null) {
  if (e !== open) { close(); problems = []; }
  open = e;
  if (e) showMonth(e.date);
  render();
  if (e) {
    const box = form.querySelector<HTMLElement>(".day-card")!;
    if (box.getBoundingClientRect().top > innerHeight - 200) box.scrollIntoView({ behavior: "smooth" });
    box.querySelector<HTMLElement>("textarea")!.focus({ preventScroll: true });
  }
}
function add(date: string) {
  close();
  const e: Ev = { name: "", date, start: "", end: "", place: "", church: "both", ministry: "", id: newId(), image: "", text: "", about: "", notes: "", email: "", popup: false, links: [] };
  draft.events.push(e); touch(); select(e);
}
function moveTo(e: Ev, date: string) {
  if (e.date !== date) change(`Moved “${e.name || "New event"}” to ${say(date, { weekday: "long", day: "numeric", month: "long" })}.`, () => { e.date = date; });
}
function turn(by: number) {
  const d = new Date(Date.UTC(year, month + by, 1));
  [year, month] = [d.getUTCFullYear(), d.getUTCMonth()];
  drawMonth();
  sheet.querySelector(".grid")!.classList.add(by < 0 ? "from-left" : "from-right");
}

/* ---------- the month ---------- */
const sheet = h("section", { class: "sheet" }), side = h("div", { class: "cal-side" }), warn = h("div", { class: "cal-warn" });
let dragged: Ev | null = null;

function drawMonth() {
  const focus = (document.activeElement as HTMLElement | null)?.dataset?.nav;
  const first = iso(year, month, 1), lead = (new Date(`${first}T12:00:00Z`).getUTCDay() + 6) % 7, days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => iso(year, month, i - lead + 1));
  const mine = draft.events.filter((e) => e.date.startsWith(first.slice(0, 7))).sort(byTime);
  sheet.replaceChildren(
    h("header", { style: `background-image:linear-gradient(180deg,rgba(15,22,32,.08) 30%,rgba(15,22,32,.74)),url("${data.pictures[month]}")` },
      h("div", {}, h("h2", { "aria-live": "polite" }, say(first, { month: "long" }), h("span", {}, String(year)))),
      h("nav", { "aria-label": "Month" }, button("←", () => turn(-1), "", { "aria-label": "Month before", "data-nav": "back" }), button("Today", () => { showMonth(data.today); drawMonth(); }, "", { "data-nav": "today" }), button("→", () => turn(1), "", { "aria-label": "Month after", "data-nav": "on" }))),
    h("div", { class: "grid", style: `--weeks:${cells.length / 7}` },
      ...["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => h("span", { class: "wd", "aria-hidden": "true" }, d)),
      ...cells.map((date) => {
        const here = draft.events.filter((e) => e.date === date).sort(byTime);
        const long = say(date, { weekday: "long", day: "numeric", month: "long" });
        const cell = h("div", {
          class: `day${date.slice(0, 7) === first.slice(0, 7) ? "" : " other"}${date === data.today ? " today" : ""}${date < data.today ? " past" : ""}`,
          onclick: (e: MouseEvent) => { if (!(e.target as Element).closest(".chip-ev")) add(date); },
          ondragover: (e: DragEvent) => { if (dragged) { e.preventDefault(); cell.classList.add("over"); } },
          ondragleave: () => cell.classList.remove("over"),
          ondrop: (e: DragEvent) => { e.preventDefault(); cell.classList.remove("over"); if (dragged) moveTo(dragged, date); dragged = null; },
        }, h("button", { type: "button", class: "num", "aria-label": `Add an event on ${long}`, title: "Add an event" }, h("b", {}, String(Number(date.slice(8)))), h("i", { "aria-hidden": "true" }, "+")),
          ...here.map((e) => h("button", {
            type: "button", class: `chip-ev is-${e.church}`, draggable: "true", "aria-pressed": String(e === open), "aria-label": `${e.name || "New event"}, ${long}${e.start ? `, ${e.start}` : ""}, ${WHERE[e.church]}`,
            onclick: () => select(e), ondragstart: (x: DragEvent) => { dragged = e; x.dataTransfer!.setData("application/x-ucc-row", e.name); }, ondragend: () => { dragged = null; },
          }, e.start || e.popup ? h("small", {}, e.start, e.popup ? icon("bell") : null) : null, h("span", {}, e.name || "New event"))));
        return cell;
      })),
    h("footer", {}, ...(["both", "espoo", "helsinki"] as const).map((k) => h("span", { class: `key is-${k}` }, WHERE[k])), h("span", { class: "tip" }, "Click a day to add an event. Drag an event to move it.")),
    // On a phone the days are too small for names.
    h("div", { class: "month-list" }, ...(mine.length ? mine.map(line) : [h("p", {}, "No events this month.")])),
  );
  if (focus) sheet.querySelector<HTMLElement>(`[data-nav="${focus}"]`)?.focus();
}

/** One event in a list, with its date like a leaf of the calendar. */
const leaf = (d: string) => h("span", { class: "leaf", "aria-hidden": "true" }, h("small", {}, dated(d) ? say(d, { month: "short" }) : "–"), h("b", {}, dated(d) ? String(Number(d.slice(8))) : "?"));
const line = (e: Ev) => h("button", { type: "button", class: `ev-line is-${e.church}`, onclick: () => select(e) }, leaf(e.date),
  h("span", {}, h("b", {}, e.name || "New event"), h("small", {}, [dated(e.date) ? say(e.date, { weekday: "long" }) : "No date yet", e.start, e.place, e.popup && "Pop-up"].filter(Boolean).join(" · "))));

/* ---------- beside it: the open event, or what is coming ---------- */
function drawSide() {
  side.replaceChildren(...(open ? [editor(open)] : agenda()));
}
function agenda() {
  const sorted = draft.events.filter((e) => dated(e.date) && e.date >= data.today).sort(byTime);
  const home = new Set(pickUpcoming(sorted.map((e) => e.date), data.today)), noDate = draft.events.filter((e) => !dated(e.date));
  const now = sorted.filter((_, i) => home.has(i)), later = sorted.filter((_, i) => !home.has(i));
  return [
    button("Add an event", () => add(""), "btn"),
    h("h2", {}, "On Home now"), ...(now.length ? now.map(line) : [h("p", {}, "Nothing planned in the next four weeks.")]),
    h("p", { class: "aside" }, "Up to six events from the next four weeks. An event leaves by itself when its day has passed."),
    ...(later.length || noDate.length ? [h("h2", {}, "Later"), ...noDate.map(line), ...later.map(line)] : []),
    goBack(ed) ?? "",
  ];
}
function editor(e: Ev) {
  const i = draft.events.indexOf(e), name = () => e.name || "New event";
  const head = h("div", { class: "day-head" });
  const drawHead = () => head.replaceChildren(leaf(e.date), h("div", {}, h("b", {}, name()), h("small", {}, dated(e.date) ? say(e.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Choose a date")));
  drawHead();
  const f = (key: "name" | "date" | "start" | "end" | "place", label: string, o: { type?: string; max?: number; placeholder?: string } = {}) =>
    textField({ id: `${i}.${key}`, label, value: e[key], error: problems.find((p) => p.field === `${i}.${key}`)?.message, set: (v) => { e[key] = v; if (key === "date") showMonth(v); touch(); drawHead(); drawMonth(); }, ...o });
  return h("section", { class: `day-card is-${e.church}` }, head,
    f("name", "What is it?", { max: 120, placeholder: "Picnic in the park" }),
    f("date", "Date", { type: "date" }),
    f("start", "Starts", { type: "time" }), f("end", "Ends", { type: "time" }),
    f("place", "Where?", { max: 160, placeholder: "UCC Offices" }),
    whoFor(e.church, (k) => { e.church = k; touch(); drawMonth(); side.querySelector(".day-card")!.className = `day-card is-${k}`; }),
    h("div", { class: "field" }, h("label", { for: "ev-min" }, "Ministry"),
      h("select", { id: "ev-min", onchange: (x: Event) => { e.ministry = (x.target as HTMLSelectElement).value; touch(); } }, h("option", { value: "" }, "None"), ...data.ministries.map((m) => h("option", { value: m.slug, selected: m.slug === e.ministry }, m.name))),
      h("small", {}, "Also shows it on that ministry’s page.")),
    ...pagePart(e, i),
    h("div", { class: "ev-acts" }, button("Done", () => select(null), "btn"),
      button("Copy to next week", () => {
        const d = new Date(`${dated(e.date) ? e.date : data.today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 7);
        change(`Copied “${name()}” to the week after.`, () => { open = { ...structuredClone(e), id: newId(), popup: false, date: d.toISOString().slice(0, 10) }; draft.events.push(open); showMonth(open.date); });
      }),
      button("Remove", () => change(`Removed “${name()}”.`, () => { open = null; draft.events.splice(draft.events.indexOf(e), 1); }))));
}

const parts = book({ form, photos: data.photos, problems: () => problems, touch, render: () => drawSide() });
const { photo, row } = parts;
/** What people read about it: on its own page, in the pop-up and in Announcements. */
function pagePart(e: Ev, i: number): (Node | string)[] {
  const wrong = (key: string) => problems.find((p) => p.field === `${i}.${key}`)?.message;
  const f = (key: "text" | "about" | "notes" | "email", label: string, o: { rows?: number; max?: number; placeholder?: string; hint?: string; type?: string }) =>
    textField({ id: `${i}.${key}`, label, value: e[key], error: wrong(key), set: (v) => { e[key] = v; if (key === "about" || key === "notes") delete e.example; touch(); }, ...o });
  const see = (view: "popup" | "page") => {
    if (!dated(e.date) || !e.name.trim()) { ed.toast("Give the event a name and a date first."); return; }
    void ed.save().then(() => seeIt(`/admin/preview/event/${draft.events.indexOf(e)}/`, { title: "Its page", ...(e.popup && { popup: view }) }));
  };
  const sooner = draft.events.filter((x) => x !== e && x.popup && x.date >= data.today && byTime(x, e) < 0).sort(byTime)[0];
  const past = dated(e.date) && e.date < data.today;
  return [
    h("h3", {}, "What people read"),
    f("text", "Short text", { rows: 2, max: 400, placeholder: "One or two sentences to invite people.", hint: "In the pop-up, in Announcements and on its page." }),
    row("Photo", photo("of the event", e.image, `${i}.image`, (id) => { e.image = id; }, { remove: true })),
    f("about", "More about it", { rows: 3, max: 5000, hint: "Only on its page. An empty line starts a new paragraph." }),
    f("notes", "Good to know", { rows: 2, max: 800, placeholder: "Children are welcome", hint: "One on each line." }),
    f("email", "Questions go to", { type: "email", max: 120, placeholder: "The Contact page" }),
    h("h3", {}, "Links and files"),
    h("p", { class: "aside" }, "On its page, in Announcements and in the bulletin, until the day has passed."),
    // Undo draws the calendar afresh; the event stays open.
    ...linksPart({ at: `${i}.links`, links: e.links, pages: data.pages, files: data.files, thing: "event", sheet: parts, touch, render: drawSide, toast: ed.toast, change: (words, fn) => change(words, fn, () => { open = draft.events[i] ?? null; }) }),
    h("h3", {}, "Pop-up"),
    row("Pop-up", h("label", { class: "check" }, h("input", { type: "checkbox", id: "ev-popup", checked: e.popup, onchange: (x: Event) => { e.popup = (x.target as HTMLInputElement).checked; touch(); render(); document.getElementById("ev-popup")!.focus(); } }), "Show it when people open the site"),
      h("small", {}, past ? "This day has passed, so it no longer shows." : e.popup && sooner ? `Shows after “${sooner.name}” on ${say(sooner.date, { day: "numeric", month: "long" })}. Only one shows at a time.` : "Once to each visitor, until its day has passed.")),
    h("div", { class: "acts last" }, e.popup ? button("See the pop-up", () => see("popup")) : "", button("See its page", () => see("page"))),
  ];
}

function render() {
  warn.replaceChildren(problemBox(problems.map((p) => p.message)) || "");
  drawMonth(); drawSide();
}
form.replaceChildren(warn, sheet, side);
render();
ed.showState();
