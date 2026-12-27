/** Computer and Phone in the switch: the real page in the place of the workbook. Point at a part to see its name, click it to go to its row. */
import { button, h } from "./ui";

/** A part of the page that can be clicked: where it is, its name, and what a click does. The first match wins. */
export type Spot = [selector: string, label: string, go: (el: HTMLElement, e: MouseEvent) => void];

const STYLE = `
  * { cursor: default !important; }
  [data-spot-box] { position: absolute; z-index: 9999; pointer-events: none; border: 3px solid #2f7de1; box-shadow: 0 0 0 2px rgba(255,255,255,.85); transition: all .16s ease-out; }
  [data-spot-box] b { position: absolute; left: -3px; top: -3px; padding: 9px 16px; background: #1f66c4; color: #fff; font: 700 17px/1.1 "Quattrocento Sans", sans-serif; white-space: nowrap; }`;

export function startStage(spots: Spot[], save: () => Promise<unknown>) {
  const root = document.querySelector<HTMLElement>("[data-editor]")!, el = root.querySelector<HTMLElement>("[data-stage]")!, sees = [...root.querySelectorAll<HTMLButtonElement>("[data-see]")];
  // An editor with more than one page changes data-stage, then calls refresh.
  const src = () => el.dataset.stage!;
  let phone = false, now: HTMLIFrameElement | null = null, next: HTMLIFrameElement | null = null, y = 0;
  const view = h("div", { class: "stage-view" });
  const tab = h("a", { href: src(), target: "_blank", rel: "noopener" }, "Open in a new tab");
  const bar = h("div", { class: "stage-bar" }, h("p", {}, "Click any part of the page to change it."), tab);
  el.append(bar, view);

  /** The page keeps its true width and is shown smaller, so it looks as it does on a computer. */
  function size() {
    const w = view.clientWidth, t = view.clientHeight;
    if (!w) return;
    const width = phone ? 390 : 1360, scale = Math.min(1, w / width, phone && w >= 700 ? t / 760 : 1);
    for (const f of view.querySelectorAll("iframe")) Object.assign(f.style, { width: `${width}px`, height: `${t / scale}px`, transform: `scale(${scale})`, left: `${Math.max(0, (w - width * scale) / 2)}px` });
  }
  new ResizeObserver(size).observe(view);

  function wire(f: HTMLIFrameElement) {
    const doc = f.contentDocument!, win = f.contentWindow!;
    // Nothing waits for an entrance here.
    doc.getElementById("mission")?.classList.remove("wash");
    doc.getElementById("who-we-are")?.classList.remove("anim");
    doc.head.append(Object.assign(doc.createElement("style"), { textContent: STYLE }));
    const box = doc.createElement("div"), tag = doc.createElement("b");
    box.dataset.spotBox = ""; box.hidden = true; box.append(tag); doc.body.append(box);
    const find = (t: EventTarget | null) => {
      for (const s of spots) { const hit = (t as Element | null)?.closest?.(s[0]) as HTMLElement | null; if (hit) return { hit, s }; }
      return null;
    };
    doc.addEventListener("mousemove", (e) => {
      const f = find(e.target);
      box.hidden = !f;
      if (!f) return;
      const r = f.hit.getBoundingClientRect();
      Object.assign(box.style, { left: `${r.left + win.scrollX}px`, top: `${r.top + win.scrollY}px`, width: `${r.width}px`, height: `${r.height}px` });
      tag.textContent = f.s[1];
    });
    doc.documentElement.addEventListener("mouseleave", () => { box.hidden = true; });
    // The slideshow's own buttons still work; every other click edits.
    const own = (e: Event) => !!(e.target as Element | null)?.closest?.(".controls");
    doc.addEventListener("click", (e) => { if (own(e)) return; e.preventDefault(); e.stopPropagation(); const f = find(e.target); f?.s[2](f.hit, e); }, true);
    doc.addEventListener("submit", (e) => e.preventDefault(), true);
    doc.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !own(e)) e.preventDefault(); }, true);
  }

  /** The new version is made ready behind the old one, then takes its place: no blinking. */
  function load() {
    next?.remove();
    tab.href = src();
    // The same page keeps its place; another page starts at the top.
    const place = () => (now?.getAttribute("src") === src() ? now.contentWindow?.scrollY ?? 0 : 0);
    const f = h("iframe", { title: "The page as visitors will see it", src: src(), tabindex: "-1" });
    next = f;
    f.addEventListener("load", () => {
      if (next !== f || !f.contentDocument?.getElementById("main")) return;
      wire(f);
      f.contentWindow!.scrollTo({ top: place(), behavior: "instant" });
      window.setTimeout(() => {
        if (next !== f) return;
        f.contentWindow!.scrollTo({ top: place(), behavior: "instant" });
        const old = now;
        now = f; next = null;
        f.classList.add("is-on");
        window.setTimeout(() => old?.remove(), 260);
      }, 220);
    });
    view.append(f); size();
  }

  function open(on: boolean) {
    if (on) y = scrollY;
    root.classList.toggle("seeing", on);
    mark();
    if (on) { scrollTo(0, 0); void save().then(load); } else scrollTo({ top: y, behavior: "instant" });
  }
  const mark = () => sees.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.see === (!root.classList.contains("seeing") ? "edit" : phone ? "phone" : "computer"))));
  sees.forEach((b) => b.addEventListener("click", () => {
    const seeing = root.classList.contains("seeing"), to = b.dataset.see;
    if (to === "edit") { if (seeing) open(false); return; }
    phone = to === "phone";
    if (seeing) { mark(); size(); } else open(true);
  }));
  return {
    /** After saving: show the new version, if the page is open. */
    refresh: () => { if (root.classList.contains("seeing")) load(); },
    close: () => { if (root.classList.contains("seeing")) open(false); },
  };
}
