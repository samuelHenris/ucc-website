/** The calendar as a wall calendar: click a day to add an event, click an event to change it, drag it to another day. */
import { pickUpcoming } from "../lib/event-strip";
import type { CalendarDraft, FieldProblem } from "./content";
import { button, h, pageData, problemBox, startEditor, textField, tool } from "./ui";

type Ev = CalendarDraft["events"][number];
const data = pageData<{ draft: CalendarDraft; version: number; live: boolean; changed: boolean; today: string; pictures: string[]; ministries: { slug: string; name: string }[] }>();
let draft = data.draft, problems: FieldProblem[] = [];
let open: Ev | null = null;
/** The month shown: year and month (0 = January). */
let [year, month] = [Number(data.today.slice(0, 4)), Number(data.today.slice(5, 7)) - 1];

const ed = startEditor<CalendarDraft>({
  url: "/admin/api/content/calendar/",
  get: () => draft, set: (d) => { draft = d; open = null; },
  version: data.version, live: data.live, changed: data.changed, fresh: "This is what the site shows now.",
  render: () => render(),
  problems: (l) => { problems = l as FieldProblem[]; if (problems[0]) { open = draft.events[Number(problems[0].field.split(".")[0])] ?? null; if (open) showMonth(open.date); } },
  published: () => ({ text: "Published. Visitors see it now.", href: "/#events" }),
});
const { form, touch, change } = ed;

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
  if (e && !e.name.trim() && !e.place.trim() && !e.start) { draft.events.splice(draft.events.indexOf(e), 1); touch(); }
}
function select(e: Ev | null) {
  if (e !== open) { close(); problems = []; }
  open = e;
  if (e) showMonth(e.date);
  render();
  if (e) {
    const box = form.querySelector<HTMLElement>(".day-card")!;
    if (box.getBoundingClientRect().top > innerHeight - 200) box.scrollIntoView({ behavior: "smooth" });
    box.querySelector<HTMLElement>("input")!.focus({ preventScroll: true });
  }
}
function add(date: string) {
  close();
  const e: Ev = { name: "", date, start: "", end: "", place: "", church: "both", ministry: "" };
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
            onclick: () => select(e), ondragstart: (x: DragEvent) => { dragged = e; x.dataTransfer!.setData("text/plain", e.name); }, ondragend: () => { dragged = null; },
          }, e.start ? h("small", {}, e.start) : null, h("span", {}, e.name || "New event"))));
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
  h("span", {}, h("b", {}, e.name || "New event"), h("small", {}, [dated(e.date) ? say(e.date, { weekday: "long" }) : "No date yet", e.start, e.place].filter(Boolean).join(" · "))));

/* ---------- beside it: the open event, or what is coming ---------- */
function drawSide() {
  side.replaceChildren(...(open ? [editor(open)] : agenda()));
}
function agenda() {
  const sorted = draft.events.filter((e) => dated(e.date) && e.date >= data.today).sort(byTime);
  const home = new Set(pickUpcoming(sorted.map((e) => e.date), data.today)), noDate = draft.events.filter((e) => !dated(e.date));
  const now = sorted.filter((_, i) => home.has(i)), later = sorted.filter((_, i) => !home.has(i));
  return [
    button("+ Add an event", () => add(""), "btn"),
    h("section", { class: "card" }, h("h2", {}, "On Home now"), h("small", {}, "Up to six events from the next four weeks. An event leaves by itself when its day has passed."),
      ...(now.length ? now.map(line) : [h("p", {}, "Nothing planned in the next four weeks.")])),
    later.length || noDate.length ? h("section", { class: "card" }, h("h2", {}, "Later"), ...noDate.map(line), ...later.map(line)) : "",
    ed.isLive() ? h("section", { class: "danger" }, button("Go back to what is on the site", () => void ed.act("discard", "Throw away the changes you have not published?"))) : "",
  ];
}
function editor(e: Ev) {
  const i = draft.events.indexOf(e), name = () => e.name || "New event";
  const head = h("div", { class: "day-head" });
  const drawHead = () => head.replaceChildren(leaf(e.date), h("div", {}, h("b", {}, name()), h("small", {}, dated(e.date) ? say(e.date, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Choose a date")));
  drawHead();
  const f = (key: "name" | "date" | "start" | "end" | "place", label: string, o: { type?: string; max?: number; placeholder?: string } = {}) =>
    textField({ id: `${i}.${key}`, label, value: e[key], error: problems.find((p) => p.field === `${i}.${key}`)?.message, set: (v) => { e[key] = v; if (key === "date") showMonth(v); touch(); drawHead(); drawMonth(); }, ...o });
  return h("section", { class: `card day-card is-${e.church}` }, head,
    f("name", "What is it?", { max: 120, placeholder: "Picnic in the park" }),
    f("date", "Date", { type: "date" }),
    h("div", { class: "half" }, f("start", "Starts", { type: "time" }), f("end", "Ends", { type: "time" })),
    f("place", "Where?", { max: 160, placeholder: "UCC Offices" }),
    h("fieldset", { class: "field" }, h("legend", {}, "Who is it for?"), h("div", { class: "who-for" }, ...(["both", "espoo", "helsinki"] as const).map((k) =>
      h("label", { class: `is-${k}` }, h("input", { type: "radio", name: "church", value: k, checked: e.church === k, onchange: () => { e.church = k; touch(); drawMonth(); side.querySelector(".day-card")!.className = `card day-card is-${k}`; } }), h("span", {}, k === "both" ? "Both" : WHERE[k]))))),
    h("div", { class: "field" }, h("label", { for: "ev-min" }, "Ministry"),
      h("select", { id: "ev-min", onchange: (x: Event) => { e.ministry = (x.target as HTMLSelectElement).value; touch(); } }, h("option", { value: "" }, "None"), ...data.ministries.map((m) => h("option", { value: m.slug, selected: m.slug === e.ministry }, m.name))),
      h("small", {}, "Also shows it on that ministry’s page.")),
    h("div", { class: "ev-acts" }, button("Done", () => select(null), "btn"),
      tool("copy", "Copy to next week", () => {
        const d = new Date(`${dated(e.date) ? e.date : data.today}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 7);
        change(`Copied “${name()}” to the week after.`, () => { open = { ...structuredClone(e), date: d.toISOString().slice(0, 10) }; draft.events.push(open); showMonth(open.date); });
      }),
      tool("bin", "Remove", () => change(`Removed “${name()}”.`, () => { open = null; draft.events.splice(draft.events.indexOf(e), 1); }))));
}

function render() {
  warn.replaceChildren(problemBox(problems.map((p) => p.message)) || "");
  drawMonth(); drawSide();
}
form.replaceChildren(warn, sheet, side);
render();
ed.showState();
