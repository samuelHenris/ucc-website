/** Shared by every editor: building the form, saving by itself, publishing, messages with undo, and the phone preview. */
export type Props = Record<string, unknown>;
type Kid = Node | string | null | false;

/** Small element builder: text always goes in as text, never as HTML. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...kids: Kid[]): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v as EventListener);
    else if (k === "value" || k === "checked" || k === "open" || k === "disabled") (e as unknown as Props)[k] = v;
    else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? "" : String(v));
  }
  e.append(...kids.filter((k): k is Node | string => k !== null && k !== false));
  return e;
}
export const button = (label: string, onclick: () => void, cls = "link", props: Props = {}) => h("button", { type: "button", class: cls, onclick, ...props }, label);
const ICONS = {
  photo: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="10" r="1.6"/><path d="m4 17 5-4 3.5 2.6L16 11.500l5 4.500"/>',
  quote: '<path d="M5 17c3-1 4-3 4-6H5V6h6v5c0 4-2 6.500-6 8M14 17c3-1 4-3 4-6h-4V6h6v5c0 4-2 6.500-6 8"/>',
  circles: '<circle cx="12" cy="8.500" r="5"/><circle cx="8.500" cy="15" r="5"/><circle cx="15.500" cy="15" r="5"/>',
  church: '<path d="M12 2v5M10 4h4M12 7l6 5v9H6v-9zM10 21v-4a2 2 0 0 1 4 0v4"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.6-4.500 3.500-6.500 7.500-6.500s6.900 2 7.500 6.500"/>',
  people: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c.5-4 3-6 6.500-6s6 2 6.500 6M16 5a3.500 3.500 0 0 1 0 6.500M18 14.500c2 .8 3.200 2.700 3.500 5.500"/>',
  calendar: '<rect x="3.500" y="5" width="17" height="15.500" rx="2.500"/><path d="M3.500 10h17M8 3v4M16 3v4"/>',
  swap: '<path d="M4 9h14l-4-4M20 15H6l4 4"/>',
  bin: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M4 16V6.500A2.500 2.500 0 0 1 6.500 4H16"/>',
  clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>',
  door: '<path d="M6 21V4.500A1.500 1.500 0 0 1 7.500 3h9A1.500 1.500 0 0 1 18 4.500V21M3.500 21h17M14.500 12v1"/>',
  play: '<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="m10 9 5 3-5 3z"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.500 2h-15zM10 20.500a2 2 0 0 0 4 0"/>',
  eye: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>',
  tick: '<path d="m5 12.500 4.500 4.500L19 7.500"/>',
} as const;
export type Icon = keyof typeof ICONS;
export function icon(name: Icon) {
  const t = document.createElement("template");
  t.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;
  return t.content.firstElementChild as SVGElement;
}
/** A small button with a picture, for doing something with what is open. */
export const tool = (name: Icon, label: string, onclick: () => void, props: Props = {}) => h("button", { type: "button", class: "soft", onclick, ...props }, icon(name), label);
export const card = (title: string, ...kids: Kid[]) => h("section", { class: "card" }, h("h2", {}, title), ...kids);
export const pageData = <T,>() => JSON.parse(document.getElementById("data")!.textContent!) as T;

/** A labelled text box with a hint, a letter limit and a message when something is wrong. */
export function textField(o: { id: string; label: string; value: string; set: (v: string) => void; hint?: string; rows?: number; type?: string; placeholder?: string; max?: number; error?: string }) {
  const props: Props = {
    id: `f-${o.id}`, value: o.value, placeholder: o.placeholder, maxlength: o.max ?? 300, "aria-invalid": o.error ? "true" : undefined,
    oninput: (e: Event) => { (e.target as HTMLElement).removeAttribute("aria-invalid"); o.set((e.target as HTMLInputElement).value); },
  };
  return h("div", { class: "field" }, h("label", { for: `f-${o.id}` }, o.label),
    o.rows ? h("textarea", { ...props, rows: o.rows }) : h("input", { ...props, type: o.type ?? "text" }),
    o.error ? h("small", { class: "err" }, o.error) : o.hint ? h("small", {}, o.hint) : null);
}
/** Both churches, Espoo or Helsinki. */
export const whoFor = (now: string, set: (k: "both" | "espoo" | "helsinki") => void) =>
  h("fieldset", { class: "field" }, h("legend", {}, "Who is it for?"), h("div", { class: "who-for" }, ...(["both", "espoo", "helsinki"] as const).map((k) =>
    h("label", { class: `is-${k}` }, h("input", { type: "radio", name: "church", value: k, checked: now === k, onchange: () => set(k) }), h("span", {}, { both: "Both", espoo: "Espoo", helsinki: "Helsinki" }[k])))));
export const problemBox = (messages: string[]): Kid =>
  messages.length ? h("div", { class: "problems", tabindex: "-1", role: "alert" }, h("b", {}, "Before this can go on the site:"), h("ul", {}, ...messages.map((m) => h("li", {}, m)))) : null;

interface Reply { version?: number; problems?: unknown[]; showing?: string }
export interface EditorOptions<T> {
  /** Where saves go. */
  url: string;
  get: () => T;
  set: (draft: T) => void;
  version: number; live: boolean; changed: boolean;
  /** Draw the form again. */
  render: () => void;
  /** Something is missing: show it (called before the form is drawn again). */
  problems: (list: unknown[]) => void;
  /** The message after publishing, with a link to the page. */
  published: (r: Reply) => { text: string; href: string };
  /** Show the saved work in the page's own preview, instead of the phone beside the form. */
  refresh?: () => void;
  /** Reload the phone preview; the default keeps the place on the page. */
  beforeReload?: (w: Window) => ((w: Window) => void) | void;
  /** What the status line says before anything is saved. */
  fresh?: string;
}

export function startEditor<T>(o: EditorOptions<T>) {
  const root = document.querySelector<HTMLElement>("[data-editor]")!;
  const $ = <E extends HTMLElement>(s: string) => root.querySelector<E>(s)!;
  const form = $("[data-form]"), stateEl = $("[data-state]"), toastEl = $("[data-toast]");
  const publishBtn = $<HTMLButtonElement>("[data-publish]"), frame = root.querySelector<HTMLIFrameElement>("[data-frame]");
  const wide = window.matchMedia("(min-width: 1100px)");
  let { version, live, changed } = o;
  let timer = 0, dirty = false, blocked = false, toastTimer = 0;
  let working: Promise<unknown> = Promise.resolve();

  function showState(text?: string, bad = false) {
    stateEl.textContent = text ?? (!version ? (o.fresh ?? "Not saved yet") : !live ? "Draft saved. Not on the site." : changed ? "Changes saved. Not on the site yet." : "On the site");
    stateEl.classList.toggle("bad", bad);
    stateEl.dataset.tone = bad ? "bad" : text ? "busy" : (live && !changed) || (!version && o.fresh) ? "live" : "draft";
    publishBtn.textContent = live ? "Publish changes" : "Publish";
    publishBtn.disabled = blocked || (!dirty && (live ? !changed : !version && !!o.fresh));
  }
  async function send(action: string): Promise<{ status: number; body: Reply }> {
    const res = await fetch(o.url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, version, draft: o.get() }) });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  }
  /** One request at a time, so each save starts from the version before it. */
  const queue = <R,>(job: () => Promise<R>): Promise<R> => { const p = working.then(job, job); working = p.catch(() => {}); return p; };

  function stopped(status: number): boolean {
    if (status === 401) {
      showState("You have been signed out. ", true);
      stateEl.append(h("a", { href: "/admin/login/", target: "_blank" }, "Sign in again"), ", then come back to this page and keep typing.");
      dirty = true;
      return true;
    }
    if (status === 409) {
      blocked = true;
      showState("This was changed in another window. ", true);
      stateEl.append(h("a", { href: "" }, "Load the newest version"));
      return true;
    }
    if (status === 400) { showState("Something is too long to save. Shorten the last text you added.", true); dirty = true; return true; }
    return false;
  }

  function touch() {
    if (blocked) return;
    dirty = true;
    o.problems([]);
    showState("Saving…");
    clearTimeout(timer);
    timer = window.setTimeout(() => void save(), 700);
  }
  const save = () => queue(async () => {
    if (!dirty || blocked) return;
    clearTimeout(timer);
    dirty = false;
    try {
      const { status, body } = await send("save");
      if (stopped(status)) return;
      if (status !== 200) throw new Error(String(status));
      version = body.version!; changed = true;
      if (!dirty) showState();
      refresh();
    } catch {
      dirty = true;
      showState("Not saved. Check the internet connection; trying again…", true);
      clearTimeout(timer);
      timer = window.setTimeout(() => void save(), 5000);
    }
  });
  window.addEventListener("beforeunload", (e) => { if (dirty && !blocked) e.preventDefault(); });

  function refresh() {
    if (!wide.matches) return;
    if (o.refresh) return o.refresh();
    if (!frame) return;
    const w = frame.contentWindow!, y = w.scrollY, after = o.beforeReload?.(w);
    frame.addEventListener("load", () => {
      after?.(frame.contentWindow!);
      frame.contentWindow!.scrollTo({ top: y, behavior: "instant" });
    }, { once: true });
    w.location.reload();
  }

  publishBtn.addEventListener("click", () => void queue(async () => {
    clearTimeout(timer);
    dirty = false;
    publishBtn.disabled = true;
    showState("Publishing…");
    try {
      const { status, body } = await send("publish");
      if (stopped(status)) return;
      if (body.version) version = body.version;
      if (status === 422) {
        changed = true;
        o.problems(body.problems!);
        o.render(); showState();
        (form.querySelector<HTMLElement>("[aria-invalid]") ?? form.querySelector<HTMLElement>(".problems"))?.focus();
        return;
      }
      if (status !== 200) throw new Error(String(status));
      live = true; changed = false;
      o.problems([]);
      o.render(); showState(); refresh();
      const p = o.published(body);
      toast(p.text, { label: "Open it", href: p.href }, true);
    } catch {
      dirty = true;
      showState("Not published. Check the internet connection and try again.", true);
      publishBtn.disabled = false;
    }
  }));

  function toast(text: string, act?: { label: string; href?: string; run?: () => void }, done = false) {
    toastEl.replaceChildren(done ? h("i", { class: "done" }, icon("tick")) : "", h("span", {}, text), act ? (act.href ? h("a", { href: act.href, target: "_blank" }, act.label) : button(act.label, () => { toastEl.hidden = true; act.run!(); })) : "");
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (toastEl.hidden = true), 9000);
  }
  /** Make a bigger change, with a way back. */
  function change(text: string, fn: () => void, back?: () => void) {
    const before = structuredClone(o.get());
    fn(); touch(); o.render();
    toast(text, { label: "Undo", run: () => { o.set(before); back?.(); touch(); o.render(); } });
  }
  /** Something that replaces the work here, after asking. */
  async function act(action: string, ask: string) {
    if (!confirm(ask)) return;
    if (action !== "discard") await save();
    await queue(async () => {
      clearTimeout(timer);
      try {
        const { status } = await send(action);
        if (stopped(status)) return;
        if (status !== 200) throw new Error();
        dirty = false; location.reload();
      } catch { showState("That did not work. Check the internet connection and try again.", true); }
    });
  }
  return { form, frame, save, touch, change, toast, act, refresh, showState, isLive: () => live, isNew: () => !version && !dirty };
}
