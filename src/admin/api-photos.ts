import type { APIRoute } from "astro";
import { uploadWidths } from "../lib/picture-widths";
import { addPhoto, isJpeg } from "../server/photos";
import { db, photoStore } from "./request";

/** A new photo, already made into its sizes by the browser: fields alt, width, height and a file for each size. */
export const POST: APIRoute = async ({ request }) => {
  const f = await request.formData().catch(() => null);
  const alt = String(f?.get("alt") ?? "").trim().slice(0, 300);
  const width = Number(f?.get("width")), height = Number(f?.get("height"));
  if (!f || !alt || !Number.isInteger(width) || !Number.isInteger(height) || width < 100 || height < 100 || width > 2400 || height > 6000) return Response.json({ error: "bad-photo" }, { status: 400 });
  const files: [number, ArrayBuffer][] = [];
  for (const w of uploadWidths(width)) {
    const file = f.get(String(w));
    if (!(file instanceof File) || file.size > 4_000_000) return Response.json({ error: "bad-photo" }, { status: 400 });
    const data = await file.arrayBuffer();
    if (!isJpeg(new Uint8Array(data))) return Response.json({ error: "bad-photo" }, { status: 400 });
    files.push([w, data]);
  }
  const chars = "abcdefghijklmnopqrstuvwxyz234567";
  const id = `up-${[...crypto.getRandomValues(new Uint8Array(12))].map((b) => chars[b % 32]).join("")}`;
  await Promise.all(files.map(([w, data]) => photoStore().put(`${id}/${w}.jpg`, data)));
  await addPhoto(db(), { id, alt, width, height });
  return Response.json({ ok: true, photo: { id, alt, thumb: `/media/${id}/${uploadWidths(width)[0]}/` } });
};
