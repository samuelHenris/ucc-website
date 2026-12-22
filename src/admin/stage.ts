/** The real page beside the form: point at a part to see its name, click it to edit it. */
import { button, h } from "./ui";

/** A part of the page that can be clicked: where it is, its name, and what a click does. The first match wins. */
export type Spot = [selector: string, label: string, go: (el: HTMLElement, e: MouseEvent) => void];

const STYLE = `
  * { cursor: default !important; }
  [data-editing] { outline: 3px solid rgba(47,125,225,.75) !important; outline-offset: 8px; border-radius: 4px; }
  section[data-editing], #hero[data-editing] { outline-offset: -4px; border-radius: 0; }
  [data-spot-box] { position: absolute; z-index: 9999; pointer-events: none; border: 3px solid #2f7de1; border-radius: 10px; box-shadow: 0 0 0 2px rgba(255,255,255,.85); transition: all .16s ease-out; }
  [data-spot-box] b { position: absolute; left: 10px; top: 10px; padding: 9px 16px; border-radius: 999px; background: #1f66c4; color: #fff; font: 700 17px/1.1 "Quattrocento Sans", sans-serif; white-space: nowrap; }`;

export function startStage(spots: Spot[], ready: (doc: Document) => void) {
  const el = document.querySelector<HTMLElement>("[data-stage]")!;
  const src = el.dataset.stage!;
  let phone = false, now: HTMLIFrameElement | null = null, next: HTMLIFrameElement | null = null;
  const view = h("div", { class: "stage-view" });
  const pick = (p: boolean) => { phone = p; [...bar.querySelectorAll("button")].forEach((b, i) => b.setAttribute("aria-pressed", String((i === 1) === p))); size(); };
  const bar = h("div", { class: "stage-bar" }, h("p", {}, "Click any part of the page to change it"),
    h("div", { class: "segs" }, button("Computer", () => pick(false), "seg", { "aria-pressed": "true" }), button("Phone", () => pick(true), "seg", { "aria-pressed": "false" })));
  const dots = h("i", { class: "dots", "aria-hidden": "true" });
  bar.prepend(dots);
  el.append(bar, view);

  /** The page keeps its true width and is shown smaller, so it looks as it does on a computer. */
  function size() {
    const w = view.clientWidth, t = view.clientHeight;
    if (!w) return;
    const scale = phone ? Math.min(1, (t - 48) / 760) : w / 1360, width = phone ? 390 : 1360, tall = phone ? t - 48 : t;
    view.classList.toggle("is-phone", phone);
    for (const f of view.querySelectorAll("iframe")) Object.assign(f.style, { width: `${width}px`, top: phone ? "24px" : "0", height: `${tall / scale}px`, transform: `scale(${scale})`, left: `${Math.max(0, (w - width * scale) / 2)}px` });
  }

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
    const f = h("iframe", { title: "The page as visitors will see it", src, tabindex: "-1" });
    next = f;
    f.addEventListener("load", () => {
      if (next !== f || !f.contentDocument?.getElementById("main")) return;
      wire(f);
      f.contentWindow!.scrollTo({ top: now?.contentWindow?.scrollY ?? 0, behavior: "instant" });
      ready(f.contentDocument);
      window.setTimeout(() => {
        if (next !== f) return;
        f.contentWindow!.scrollTo({ top: now?.contentWindow?.scrollY ?? 0, behavior: "instant" });
        const old = now;
        now = f; next = null;
        f.classList.add("is-on");
        window.setTimeout(() => old?.remove(), 260);
      }, 220);
    });
    view.append(f); size();
  }
  // On small screens there is no room for the page; it loads when there is.
  new ResizeObserver(() => { size(); if (view.clientWidth && !now && !next) load(); }).observe(view);

  const doc = () => now?.contentDocument ?? null;
  return {
    refresh: () => { if (view.clientWidth) load(); },
    doc,
    show: (selector: string) => {
      const x = doc()?.querySelector(selector);
      if (x) now!.contentWindow!.scrollTo({ top: x.getBoundingClientRect().top + now!.contentWindow!.scrollY - (selector.startsWith("#") ? 0 : 160), behavior: "smooth" });
    },
  };
}
