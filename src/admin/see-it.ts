/** An event's page or pop-up as visitors will see it, in a window over the calendar. */
import { button, h } from "./ui";

export function seeIt(src: string, view: "popup" | "page", popup: boolean) {
  let phone = false;
  const frame = h("iframe", { title: "As visitors will see it" }), space = h("div", { class: "see-space" }, frame);
  const go = (v: typeof view) => { view = v; frame.src = v === "popup" ? `${src}?popup` : src; mark(); };
  const seg = (label: string, on: () => boolean, run: () => void) => { const b = button(label, () => { run(); mark(); }, "seg"); marks.push(() => b.setAttribute("aria-pressed", String(on()))); return b; };
  const marks: (() => void)[] = [];
  const mark = () => { marks.forEach((m) => m()); size(); };
  const size = () => {
    const w = space.clientWidth, t = space.clientHeight, width = phone ? 390 : 1280, k = Math.min(1, phone ? t / 780 : w / width);
    Object.assign(frame.style, { width: `${width}px`, height: `${t / k}px`, transform: `scale(${k})`, left: `${Math.max(0, (w - width * k) / 2)}px` });
  };
  // It is only for looking: links stay put, the pop-up's own buttons work.
  frame.addEventListener("load", () => frame.contentDocument?.addEventListener("click", (e) => { if ((e.target as Element).closest?.("a")) e.preventDefault(); }, true));
  const watch = new ResizeObserver(size);
  const box = h("dialog", { class: "see", "aria-label": "As visitors will see it", onclose: () => { watch.disconnect(); box.remove(); }, onclick: (e: MouseEvent) => { if (e.target === box) box.close(); } },
    h("div", { class: "see-top" },
      popup ? h("div", { class: "segs" }, seg("Pop-up", () => view === "popup", () => go("popup")), seg("Its page", () => view === "page", () => go("page"))) : h("h2", {}, "Its page"),
      h("div", { class: "segs" }, seg("Computer", () => !phone, () => { phone = false; }), seg("Phone", () => phone, () => { phone = true; })),
      button("✕", () => box.close(), "icon", { "aria-label": "Close" })),
    space);
  document.body.append(box);
  box.showModal();
  watch.observe(space);
  go(view);
}
