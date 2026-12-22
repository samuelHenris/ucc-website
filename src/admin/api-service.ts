import type { APIRoute } from "astro";
import { currentDate, todayInFinland } from "../lib/bulletin-weeks";
import { discardChanges, publishedWeeks, publishSunday, saveDraft, takeDown } from "../server/sundays";
import { draftSchema } from "./draft";
import { db, isDate } from "./request";

const json = (body: unknown, status = 200) => Response.json(body, { status });

export const POST: APIRoute = async ({ params, request }) => {
  const { date } = params;
  if (!isDate(date)) return json({ error: "bad-date" }, 400);
  const body = (await request.json().catch(() => null)) as { action?: string; version?: number; draft?: unknown } | null;
  if (!body) return json({ error: "bad-request" }, 400);

  if (body.action === "takedown") { await takeDown(db(), date); return json({ ok: true }); }
  if (body.action === "discard") { await discardChanges(db(), date); return json({ ok: true }); }
  if (body.action !== "save" && body.action !== "publish") return json({ error: "bad-request" }, 400);

  const draft = draftSchema.safeParse(body.draft);
  if (!draft.success || !Number.isInteger(body.version)) return json({ error: "too-long" }, 400);
  const saved = await saveDraft(db(), date, draft.data, body.version!);
  if (!saved.ok) return json({ error: "conflict" }, 409);
  if (body.action === "save") return json({ ok: true, version: saved.version });

  const r = await publishSunday(db(), date, saved.version);
  if (r.ok) {
    const showing = currentDate((await publishedWeeks(db())).map((w) => w.date), todayInFinland());
    return json({ ok: true, version: saved.version, showing });
  }
  if (r.reason === "conflict") return json({ error: "conflict" }, 409);
  return json({ error: "problems", version: saved.version, problems: r.problems }, 422);
};
