import type { APIRoute } from "astro";
import { photoStore } from "./request";

/** A PDF or a photo the church added. A photo comes at one size. The address never changes meaning, so browsers may keep it. */
export const GET: APIRoute = async ({ params }) => {
  const { id = "", size = "" } = params;
  if (/^pdf-[a-z0-9]{12}$/.test(id)) {
    const page = /^_(\d{1,2})$/.exec(size)?.[1];
    if (page) {
      const picture = await photoStore().get(`${id}/${page}.jpg`, "stream");
      if (!picture) return new Response("This file is no longer here.", { status: 404 });
      return new Response(picture, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" } });
    }
    if (!/^[a-z0-9-]{1,60}$/.test(size)) return new Response("Not found", { status: 404 });
    const file = await photoStore().get(`${id}.pdf`, "stream");
    if (!file) return new Response("This file is no longer here.", { status: 404 });
    // Kept only briefly by browsers, since it will be deleted; and never listed by search engines.
    return new Response(file, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${size}.pdf"`, "Cache-Control": "public, max-age=3600", "X-Content-Type-Options": "nosniff", "X-Robots-Tag": "noindex" } });
  }
  if (!/^up-[a-z0-9]{12}$/.test(id) || !/^\d{2,4}$/.test(size)) return new Response("Not found", { status: 404 });
  const body = await photoStore().get(`${id}/${size}.jpg`, "stream");
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(body, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
};
