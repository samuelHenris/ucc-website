/** Links and files under an event or a notice: a page of the site, another website such as Spotify, or a PDF. */
import { fileIdOf, MAX_LINKS, MAX_PDF, sizeText, type SiteLink } from "../lib/links";
import type { book } from "./book";
import { button, h } from "./ui";

interface Options {
  /** Where they are in the draft: "notices.2.links". */
  at: string;
  links: SiteLink[];
  pages: [string, string][];
  /** The PDFs that still exist; new ones join it. */
  files: string[];
  /** What the PDF goes with, for the words about deleting: "event" or "notice". */
  thing: "event" | "notice";
  sheet: Pick<ReturnType<typeof book>, "text" | "select" | "row" | "add" | "focusField" | "wrong">;
  touch: () => void;
  render: () => void;
  change: (text: string, fn: () => void) => void;
  toast: (text: string) => void;
}

export function linksPart({ at, links, pages, files, thing, sheet, touch, render, change, toast }: Options): Node[] {
  const { text, select, row, add, focusField, wrong } = sheet;
  const push = (l: SiteLink, focus: string) => { links.push(l); touch(); render(); focusField(`${at}.${links.length - 1}.${focus}`); };
  const remove = (k: number, what: string) => button("Remove", () => change(`${what} removed.`, () => { links.splice(k, 1); }), "link", { "aria-label": `Remove ${what}` });
  /** For a wrong or private PDF: gone for good, so it asks first and has no Undo. */
  const deleteNow = async (l: SiteLink, file: string, b: HTMLButtonElement) => {
    const name = l.label || "this PDF";
    if (!confirm(`Delete “${name}” now?\n\nIt comes off the site straight away, everywhere it is used, and can’t be brought back. Someone who has already opened it may still have a copy.`)) return;
    b.disabled = true; b.textContent = "Deleting…";
    const res = await fetch(`/admin/api/files/?id=${file}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) {
      b.disabled = false; b.textContent = "Delete now";
      toast(res?.status === 401 ? "Not deleted: you have been signed out. Sign in again in another tab, then try once more." : "Not deleted. Check the internet connection and try again.");
      return;
    }
    if (files.includes(file)) files.splice(files.indexOf(file), 1);
    if (links.includes(l)) links.splice(links.indexOf(l), 1);
    touch(); render(); toast(`“${name}” is deleted and off the site.`);
  };
  return [
    ...links.flatMap((l, k): Node[] => {
      const id = `${at}.${k}`, file = fileIdOf(l.href);
      if (file) {
        const gone = !files.includes(file);
        return [
          row("PDF", gone ? h("span", {}, "Deleted") : h("a", { class: "pdf-name", href: l.href, target: "_blank" }, [l.pages ? `${l.pages.length} ${l.pages.length === 1 ? "page" : "pages"}` : "Opens as a file", l.size && sizeText(l.size)].filter(Boolean).join(", ")),
            button("Replace", () => choosePdf(l.label, thing, (n) => { files.push(fileIdOf(n.href)!); delete l.pages; Object.assign(l, n); touch(); render(); focusField(`${id}.label`); }), "link", { "aria-label": `Replace ${l.label || "the PDF"}` }), remove(k, l.label || "PDF"),
            gone ? null : button("Delete now", () => void deleteNow(l, file, document.getElementById(`del-${file}`) as HTMLButtonElement), "link", { id: `del-${file}`, "aria-label": `Delete ${l.label || "the PDF"} now` }),
            gone && !wrong(`${id}.href`) ? h("small", { class: "err" }, "This PDF has been deleted. Add it again to use it, or remove it.") : wrong(`${id}.href`)),
          text(l, "label", `${id}.label`, "Words on it", { max: 40, placeholder: "Where to park" }),
        ];
      }
      const own = pages.some(([, to]) => to === l.href);
      return [
        row("Link", select(`${id}.to`, `Link ${k + 1} goes to`, own ? l.href : "", [["", "Another website"] as const, ...pages.map(([name, to]) => [to, name] as const)], (to) => {
          const p = pages.find((x) => x[1] === to); Object.assign(l, p ? { label: p[0], href: p[1] } : { label: "", href: "" }); render();
        }), remove(k, l.label || `link ${k + 1}`)),
        ...(own ? [] : [text(l, "href", `${id}.href`, "Web address", { max: 400, placeholder: "https://", hint: "Paste it here: a Spotify playlist, a sign-up form, a map." })]),
        text(l, "label", `${id}.label`, "Words on it", { max: 40, placeholder: "Listen on Spotify" }),
      ];
    }),
    links.length < MAX_LINKS ? h("div", { class: "add-two" },
      add("Add a link", () => push({ label: "", href: "" }, "href")),
      add("Add a PDF", () => choosePdf("", thing, (n) => { files.push(fileIdOf(n.href)!); push(n, "label"); }))) : h("p", { class: "aside" }, `That is all ${MAX_LINKS}.`),
  ];
}

const NOT_PDF = "This file is not a PDF. In Word, choose Save as, then PDF.";
/** Choose a PDF from this device and name it. */
function choosePdf(name: string, thing: "event" | "notice", done: (l: SiteLink) => void) {
  const say = h("p", { class: "err", role: "alert" });
  const file = h("input", { type: "file", accept: "application/pdf,.pdf", id: "new-pdf" });
  const label = h("input", { type: "text", id: "new-pdf-name", maxlength: 40, placeholder: "Where to park", value: name });
  const go = button("Add this PDF", async () => {
    say.textContent = "";
    const f = file.files?.[0];
    if (!f) { say.textContent = "Choose a PDF first."; file.focus(); return; }
    if (f.size > MAX_PDF) { say.textContent = `This PDF is ${sizeText(f.size)}. The most is ${sizeText(MAX_PDF)}: save a smaller copy and try again.`; return; }
    if (!label.value.trim()) { say.textContent = "Give it a name people will understand."; label.focus(); return; }
    go.disabled = true; go.textContent = "Adding…";
    try { const l = await send(f, label.value.trim(), (words) => { go.textContent = words; }); box.close(); done(l); }
    catch (e) { say.textContent = (e as Error).message; go.disabled = false; go.textContent = "Add this PDF"; }
  }, "btn");
  const box = h("dialog", { class: "picker small", "aria-label": "Add a PDF", onclose: () => box.remove() },
    h("div", { class: "picker-top" }, h("h2", {}, "Add a PDF"), button("✕", () => box.close(), "icon", { "aria-label": "Close" })),
    h("div", { class: "add-photo" },
      h("div", { class: "field" }, h("label", { for: "new-pdf" }, "PDF from this device"), file),
      h("div", { class: "field" }, h("label", { for: "new-pdf-name" }, "Name"), label, h("small", {}, "The words people press.")),
      h("p", { class: "pdf-note" }, "Anyone can open it, so no phone lists or children’s names. ", `It is deleted a week after the ${thing} ${thing === "event" ? "is over" : "ends"}, or a week after you remove it.`),
      say, go));
  document.body.append(box);
  box.showModal();
}

async function send(file: File, name: string, say: (words: string) => void): Promise<SiteLink> {
  if (!(await file.slice(0, 1024).text()).includes("%PDF-")) throw new Error(NOT_PDF);
  const { pdfPages } = await import("./pdf-pages");
  const pages = await pdfPages(file, (n, of) => say(`Page ${n} of ${of}…`));
  say("Sending…");
  const body = new FormData();
  body.set("name", name); body.set("file", file);
  pages.forEach((p, i) => body.append("page", p.blob, `${i + 1}.jpg`));
  const res = await fetch("/admin/api/files/", { method: "POST", body }).catch(() => null);
  if (res?.status === 401) throw new Error("You have been signed out. Sign in again in another tab, then try once more.");
  const reply = (await res?.json().catch(() => null)) as { error?: string; file?: SiteLink } | null | undefined;
  if (reply?.error === "not-pdf") throw new Error(NOT_PDF);
  if (!res?.ok || !reply?.file) throw new Error("The PDF could not be sent. Check the internet connection and try again.");
  const { label, href, size } = reply.file;
  return { label, href, ...(size && { size }), ...(pages.length && { pages: pages.map((p): [number, number] => [p.width, p.height]) }) };
}
