/** The workbook: every part of a page on one sheet, as rows (a name, then the words) and tables. */
import type { FieldProblem } from "./content";
import { choosePhoto, type PhotoChoice } from "./photos";
import { button, h, problemBox, textField } from "./ui";

export type TextOptions = { hint?: string; rows?: number; max?: number; type?: string; placeholder?: string; /** Also runs on every letter. */ then?: () => void };
type Cell = Node | string | null;
export interface Row { cells: Cell[]; /** A row under this one, over the whole width. */ more?: Node | null; cls?: string; /** Can be dragged by its first cell. */ drag?: { n: number; move: (from: number, to: number) => void } }
/** A row that names the ones under it. */
export interface Group { group: Node }

export function book(o: { form: HTMLElement; photos: PhotoChoice[]; problems: () => FieldProblem[]; touch: () => void; render: () => void }) {
  const { form, photos, touch, render } = o;
  const error = (id: string) => o.problems().find((p) => p.field === id)?.message;
  const thumb = (id: string) => photos.find((p) => p.id === id);
  const wrong = (id: string) => (error(id) ? h("small", { class: "err" }, error(id)!) : null);

  /** A row with a text box for obj[key]. */
  const text = <T extends object, K extends keyof T>(obj: T, key: K, id: string, label: string, { then, ...rest }: TextOptions = {}) =>
    textField({ id, label, value: obj[key] as string, error: error(id), ...rest, set: (v) => { (obj[key] as string) = v; touch(); then?.(); } });
  /** The same box inside a table, named by its column. */
  function cell<T extends object, K extends keyof T>(obj: T, key: K, id: string, label: string, { rows, type, max = 300, placeholder, then }: TextOptions = {}) {
    const props = { id: `f-${id}`, "aria-label": label, value: obj[key], maxlength: max, placeholder, "aria-invalid": error(id) ? "true" : undefined,
      oninput: (e: Event) => { const el = e.target as HTMLInputElement; el.removeAttribute("aria-invalid"); (obj[key] as string) = el.value.replace(/\n/g, rows ? "\n" : " "); touch(); then?.(); } };
    // Words wrap in their column, so even short ones are a growing box; Enter makes no new line there.
    const box = type ? h("input", { ...props, type }) : h("textarea", { ...props, rows: rows ?? 1, onkeydown: (e: KeyboardEvent) => { if (!rows && e.key === "Enter") e.preventDefault(); } });
    return h("div", {}, box, wrong(id));
  }
  const select = (id: string, label: string, now: string, options: readonly (readonly [string, string])[], set: (v: string) => void) =>
    h("select", { id: `f-${id}`, "aria-label": label, onchange: (e: Event) => { set((e.target as HTMLSelectElement).value); touch(); } }, ...options.map(([v, name]) => h("option", { value: v, selected: v === now }, name)));
  /** A row with something else than a text box in it. */
  const row = (label: string, ...kids: (Node | string | null)[]) => h("div", { class: "field" }, h("span", { class: "name" }, label), h("div", { class: "what" }, ...kids));

  /** A photo; `focus` lets people choose what stays in view when it is cropped. */
  function photo(label: string, id: string, field: string, set: (id: string) => void, more: { round?: boolean; remove?: boolean; tall?: boolean; empty?: string; focus?: { get: () => string; set: (v: string) => void } } = {}) {
    const p = thumb(id), { focus } = more, pick = () => choosePhoto(photos, id, (n) => { set(n.id); focus?.set(""); touch(); render(); document.getElementById(`f-${field}`)?.focus(); });
    return h("div", { class: `photo${more.round ? " round" : ""}${more.tall ? " tall" : ""}` },
      h("button", { type: "button", id: `f-${field}`, class: "pic", onclick: pick, "aria-label": `${p ? "Change" : "Choose"} photo: ${label}`, "aria-invalid": error(field) ? "true" : undefined },
        p ? h("img", { src: p.thumb, alt: "", style: focus?.get() ? `object-position:${focus.get()}` : undefined }) : h("span", {}, more.empty || "None")),
      h("div", { class: "acts" }, button(p ? "Change" : "Choose", pick, "link", { "aria-hidden": "true", tabindex: "-1" }),
        p && focus ? button("Adjust", () => adjust(p, focus), "link", { "aria-label": `Choose what stays in view: ${label}` }) : null,
        p && more.remove ? button("Remove", () => { set(""); touch(); render(); }, "link", { "aria-label": `Remove photo: ${label}` }) : null),
      wrong(field));
  }
  /** The whole photo with a ring on the part that must stay in view. */
  function adjust(p: PhotoChoice, focus: { get: () => string; set: (v: string) => void }) {
    let [x, y] = (focus.get() || "50% 50%").replace("center", "50%").split(" ").map((v) => parseInt(v)) as [number, number];
    const ring = h("i", {}), put = (a: number, b: number, save = true) => {
      const c = (n: number) => Math.round(Math.min(100, Math.max(0, n)));
      [x, y] = [c(a), c(b)]; ring.style.left = `${x}%`; ring.style.top = `${y}%`;
      if (save) { focus.set(`${x}% ${y}%`); touch(); }
    };
    const at = (e: MouseEvent) => { const r = big.getBoundingClientRect(); put(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100); };
    const big: HTMLElement = h("button", { type: "button", class: "focus-pick", "aria-label": "Part to keep in view. Click the photo, or use the arrow keys.",
      onclick: (e: MouseEvent) => { if (e.detail) at(e); }, onpointermove: (e: PointerEvent) => { if (e.buttons === 1) at(e); },
      onkeydown: (e: KeyboardEvent) => { const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key]; if (d) { e.preventDefault(); put(x + d[0]!, y + d[1]!); } } }, h("img", { src: p.thumb, alt: "", draggable: "false" }), ring);
    put(x, y, false);
    const box = h("dialog", { class: "adjust", "aria-label": "What must stay in view?", onclose: () => { box.remove(); render(); } }, h("h2", {}, "What must stay in view?"), h("p", {}, "Click the most important part of the photo, such as a face."), big, button("Done", () => box.close(), "btn"));
    document.body.append(box); box.showModal();
  }

  /** The buttons at the end of a row in a list. */
  const order = (n: number, count: number, move: (from: number, to: number) => void, what: string, remove?: () => void, more?: Node) => h("div", { class: "acts" },
    button("↑", () => { move(n, n - 1); back(what, "up"); }, "icon", { disabled: n === 0, "aria-label": `Move up: ${what}` }), button("↓", () => { move(n, n + 1); back(what, "down"); }, "icon", { disabled: n === count - 1, "aria-label": `Move down: ${what}` }),
    more ?? null, remove ? button("Remove", remove, "link", { "aria-label": `Remove: ${what}` }) : null);
  /** After moving, the same arrow keeps the focus, unless it has reached the end. */
  function back(what: string, way: "up" | "down") {
    const all = [...form.querySelectorAll<HTMLButtonElement>(".icon")], find = (w: string) => all.find((b) => b.getAttribute("aria-label") === `Move ${w}: ${what}` && !b.disabled);
    (find(way) ?? find(way === "up" ? "down" : "up"))?.focus();
  }
  let dragged: { table: string; n: number } | null = null;
  const mover = <T,>(list: T[]) => (from: number, to: number) => { list.splice(to, 0, ...list.splice(from, 1)); touch(); render(); };

  /** `cols`: names of the columns; "" for one that needs none (the numbers, the buttons). */
  function table(name: string, cols: string[], rows: (Row | Group)[]) {
    return h("table", { "data-name": name }, h("thead", {}, h("tr", {}, ...cols.map((c) => h("th", { scope: "col" }, c)))), h("tbody", {}, ...rows.flatMap((r) => {
      if ("group" in r) return [h("tr", { class: "group" }, h("td", { colspan: cols.length }, r.group))];
      const { drag } = r;
      const tr = h("tr", { class: `${r.cls ?? ""}${r.more ? " open" : ""}`, ...(drag && {
        ondragover: (e: DragEvent) => { if (dragged?.table === name) { e.preventDefault(); tr.classList.add("over"); } }, ondragleave: () => tr.classList.remove("over"),
        ondrop: (e: DragEvent) => { e.preventDefault(); tr.classList.remove("over"); if (dragged?.table === name && dragged.n !== drag.n) drag.move(dragged.n, drag.n); dragged = null; },
      }) }, ...r.cells.map((c, i) => h("td", { "data-label": cols[i] || undefined, ...(drag && i === 0 && { class: "grip", draggable: "true", title: "Drag to move", ondragstart: (e: DragEvent) => { dragged = { table: name, n: drag.n }; e.dataTransfer!.setData("application/x-ucc-row", name); }, ondragend: () => { dragged = null; } }) }, c)));
      return r.more ? [tr, h("tr", { class: "more" }, h("td", { colspan: cols.length }, r.more))] : [tr];
    })));
  }
  const section = (id: string, title: string, ...kids: (Node | null)[]) => h("section", { id: `part-${id}` }, h("h2", {}, title), ...kids.filter((x) => x !== null));
  const add = (label: string, run: () => void) => button(label, run, "add");
  const note = (...kids: (Node | string)[]) => h("p", { class: "aside" }, ...kids);

  /** Draws the sheet again; the place on it and the cursor stay. */
  function draw(sections: Node[], foot: Node | null) {
    const y = scrollY, id = document.activeElement?.id;
    form.replaceChildren(problemBox(o.problems().map((p) => p.message)) || "", ...sections, foot ?? "");
    if (id && form.contains(document.getElementById(id))) document.getElementById(id)!.focus({ preventScroll: true });
    scrollTo({ top: y, behavior: "instant" });
  }
  /** Put the cursor in a box, or show the top of a part. */
  function focusField(field: string) {
    const f = document.getElementById(`f-${field}`);
    if (f) { f.focus({ preventScroll: true }); f.scrollIntoView({ block: "center" }); } else document.getElementById(`part-${field}`)?.scrollIntoView();
  }
  return { text, cell, select, row, photo, order, mover, table, section, add, note, draw, focusField, thumb, wrong };
}
/** The last line of a sheet. */
export const goBack = (ed: { isLive: () => boolean; act: (a: string, ask: string) => Promise<void> }) =>
  ed.isLive() ? h("p", { class: "danger" }, button("Go back to what is on the site", () => void ed.act("discard", "Throw away the changes you have not published?"))) : null;
