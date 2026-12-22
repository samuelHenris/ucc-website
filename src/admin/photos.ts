/** Choosing a photo, and adding a new one: it is made into its sizes here, so only small files are sent. */
import { uploadWidths } from "../lib/picture-widths";
import { button, h } from "./ui";

export interface PhotoChoice { id: string; alt: string; thumb: string }

async function shrink(file: File, alt: string): Promise<PhotoChoice> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => { throw new Error("This file can’t be opened as a photo. Save it as JPG or PNG and try again."); });
  const top = Math.min(img.width, 2400), height = Math.round((img.height * top) / img.width);
  if (top < 600) throw new Error("This photo is too small and would look blurry. Choose one at least 600 pixels wide.");
  const body = new FormData();
  body.set("alt", alt); body.set("width", String(top)); body.set("height", String(height));
  for (const w of uploadWidths(top)) {
    const c = document.createElement("canvas");
    c.width = w; c.height = Math.round((img.height * w) / img.width);
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.82));
    if (!blob) throw new Error("This photo is too large for this browser. Make it smaller and try again.");
    body.set(String(w), blob, `${w}.jpg`);
  }
  const res = await fetch("/admin/api/photos/", { method: "POST", body }).catch(() => null);
  if (res?.status === 401) throw new Error("You have been signed out. Sign in again in another tab, then try once more.");
  if (!res?.ok) throw new Error("The photo could not be sent. Check the internet connection and try again.");
  return ((await res.json()) as { photo: PhotoChoice }).photo;
}

/** Opens the photo list; `pick` gets the chosen one. New photos join `photos`. */
export function choosePhoto(photos: PhotoChoice[], current: string, pick: (p: PhotoChoice) => void) {
  const say = h("p", { class: "err", role: "alert" });
  const done = (p: PhotoChoice) => { box.close(); pick(p); };
  const file = h("input", { type: "file", accept: "image/*", id: "new-photo" });
  const alt = h("input", { type: "text", id: "new-photo-alt", maxlength: 300, placeholder: "Children singing at the front of church" });
  const add = button("Add this photo", async () => {
    say.textContent = "";
    const f = file.files?.[0];
    if (!f) { say.textContent = "Choose a photo first."; file.focus(); return; }
    if (!alt.value.trim()) { say.textContent = "Say what the photo shows."; alt.focus(); return; }
    add.disabled = true; add.textContent = "Adding…";
    try { const p = await shrink(f, alt.value.trim()); photos.unshift(p); done(p); }
    catch (e) { say.textContent = (e as Error).message; add.disabled = false; add.textContent = "Add this photo"; }
  }, "btn");
  const box = h("dialog", { class: "picker", "aria-label": "Choose a photo", onclose: () => box.remove() },
    h("div", { class: "picker-top" }, h("h2", {}, "Choose a photo"), button("✕", () => box.close(), "icon", { "aria-label": "Close" })),
    h("details", { class: "add-photo" }, h("summary", {}, "+ Add a new photo"),
      h("div", { class: "field" }, h("label", { for: "new-photo" }, "Photo from this device"), file),
      h("div", { class: "field" }, h("label", { for: "new-photo-alt" }, "What does it show?"), alt, h("small", {}, "Read aloud to people who can’t see the photo. Ask before using photos of people, and always for children.")),
      say, add),
    h("div", { class: "photo-grid" }, ...photos.map((p) => h("button", { type: "button", "aria-pressed": String(p.id === current), title: p.alt, onclick: () => done(p) }, h("img", { src: p.thumb, alt: p.alt, loading: "lazy" })))));
  document.body.append(box);
  box.showModal();
}
