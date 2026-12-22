import type { APIRoute } from "astro";
import { photoStore } from "./request";

/** A photo the church added, at one size. The address never changes meaning, so browsers may keep it. */
export const GET: APIRoute = async ({ params }) => {
  const { id = "", size = "" } = params;
  if (!/^up-[a-z0-9]{12}$/.test(id) || !/^\d{2,4}$/.test(size)) return new Response("Not found", { status: 404 });
  const body = await photoStore().get(`${id}/${size}.jpg`, "stream");
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(body, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" } });
};
