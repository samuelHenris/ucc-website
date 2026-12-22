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
  const discardBtn = root.querySelector<HTMLButtonElement>("[data-discard]");
  const wide = window.matchMedia("(min-width: 1100px)");
  let { version, live, changed } = o;
  let timer = 0, dirty = false, blocked = false, toastTimer = 0;
  let working: Promise<unknown> = Promise.resolve();

  function showState(text?: string, bad = false) {
    stateEl.textContent = text ?? (!version ? (o.fresh ?? "Not saved yet") : !live ? "Draft saved. Not on the site." : changed ? "Changes saved. Not on the site yet." : "On the site");
    stateEl.classList.toggle("bad", bad);
    publishBtn.textContent = live ? "Publish changes" : "Publish";
    publishBtn.disabled = blocked || (!dirty && (live ? !changed : !version && !!o.fresh));
    if (discardBtn) discardBtn.hidden = blocked || !live || !(changed || dirty);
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
      toast(p.text, { label: "Open it", href: p.href });
    } catch {
      dirty = true;
      showState("Not published. Check the internet connection and try again.", true);
      publishBtn.disabled = false;
    }
  }));

  function toast(text: string, act?: { label: string; href?: string; run?: () => void }) {
    toastEl.replaceChildren(h("span", {}, text), act ? (act.href ? h("a", { href: act.href, target: "_blank" }, act.label) : button(act.label, () => { toastEl.hidden = true; act.run!(); })) : "");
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
  discardBtn?.addEventListener("click", () => void act("discard", "Throw away the changes you have not published?"));
  return { form, frame, touch, change, toast, act, refresh, showState, isLive: () => live, isNew: () => !version && !dirty };
}
