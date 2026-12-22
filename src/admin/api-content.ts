import type { APIRoute } from "astro";
import { discardDoc, DOCS, isDocKey, publishDoc, saveDoc, type Docs } from "../server/docs";
import { db } from "./request";

const json = (body: unknown, status = 200) => Response.json(body, { status });

export const POST: APIRoute = async ({ params, request }) => {
  const { key } = params;
  if (!isDocKey(key)) return json({ error: "bad-request" }, 400);
  const body = (await request.json().catch(() => null)) as { action?: string; version?: number; draft?: unknown } | null;
  if (body?.action === "discard") { await discardDoc(db(), key); return json({ ok: true }); }
  if (body?.action !== "save" && body?.action !== "publish") return json({ error: "bad-request" }, 400);
  const draft = DOCS[key].schema.safeParse(body.draft);
  if (!draft.success || !Number.isInteger(body.version)) return json({ error: "too-long" }, 400);
  const saved = await saveDoc(db(), key, draft.data as Docs[typeof key], body.version!);
  if (!saved.ok) return json({ error: "conflict" }, 409);
  if (body.action === "save") return json(saved);
  const r = await publishDoc(db(), key, saved.version);
  if (r.ok) return json(saved);
  return r.reason === "conflict" ? json({ error: "conflict" }, 409) : json({ error: "problems", version: saved.version, problems: r.problems }, 422);
};
