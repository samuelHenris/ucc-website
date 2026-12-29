import type { APIRoute } from "astro";
import { todayInFinland } from "../lib/bulletin-weeks";
import { slugOf } from "../lib/event-pages";
import { MAX_PAGES, MAX_PDF } from "../lib/links";
import { addFile, deleteFile, forgetFile, isPdf } from "../server/files";
import { isJpeg } from "../server/photos";
import { db, photoStore } from "./request";

/** All the pictures of one PDF together. */
const MAX_PICTURES = 30_000_000;

/** A new PDF for an event or a notice: fields file and name, and page (a JPEG, made by the browser) for each page in order. */
export const POST: APIRoute = async ({ request }) => {
  const bad = (error: string) => Response.json({ error }, { status: 400 });
  if (Number(request.headers.get("content-length")) > MAX_PDF + MAX_PICTURES + 50_000) return bad("too-big");
  const f = await request.formData().catch(() => null);
  const file = f?.get("file"), name = String(f?.get("name") ?? "").trim().slice(0, 40);
  if (!(file instanceof File) || !name) return bad("bad-file");
  if (file.size > MAX_PDF) return bad("too-big");
  const data = await file.arrayBuffer();
  if (!isPdf(new Uint8Array(data))) return bad("not-pdf");
  const pictures: ArrayBuffer[] = [];
  const sent = f!.getAll("page");
  if (sent.length > MAX_PAGES) return bad("bad-file");
  for (const p of sent) {
    const picture = p instanceof File ? await p.arrayBuffer() : null;
    if (!picture || !isJpeg(new Uint8Array(picture))) return bad("bad-file");
    pictures.push(picture);
  }
  const chars = "abcdefghijklmnopqrstuvwxyz234567";
  const id = `pdf-${[...crypto.getRandomValues(new Uint8Array(12))].map((b) => chars[b % 32]).join("")}`;
  // Listed first, so the clean-up always knows about a stored file.
  await addFile(db(), { id, name, size: data.byteLength, pages: pictures.length }, todayInFinland());
  const store = photoStore(), keys = [`${id}.pdf`, ...pictures.map((_, i) => `${id}/${i + 1}.jpg`)];
  try { await Promise.all([data, ...pictures].map((d, i) => store.put(keys[i]!, d))); }
  catch (e) { await Promise.allSettled(keys.map((k) => store.delete(k))); await forgetFile(db(), id); throw e; }
  return Response.json({ ok: true, file: { id, label: name, href: `/media/${id}/${slugOf(name).slice(0, 60) || "file"}/`, size: data.byteLength } });
};

/** Delete a PDF now (?id=pdf-…). One that is already gone is fine too. */
export const DELETE: APIRoute = async ({ url }) => {
  const id = url.searchParams.get("id") ?? "";
  if (!/^pdf-[a-z0-9]{12}$/.test(id)) return Response.json({ error: "bad-file" }, { status: 400 });
  await deleteFile(db(), photoStore(), id);
  return Response.json({ ok: true });
};
