/** Bulletins on Cloudflare: what the admin has published. Until the first one is, the examples show. */
import { env } from "cloudflare:workers";
import type { Bulletin } from "../content/schema";
import type { Week } from "../lib/bulletin-weeks";
import * as examples from "./bulletins-static";
import type { Db } from "./db";
import { publishedServices, publishedWeeks } from "./sundays";

const db = () => (env as unknown as { DB: Db }).DB;

export async function loadWeeks(): Promise<Week[]> {
  const weeks = await publishedWeeks(db());
  return weeks.length ? weeks : examples.loadWeeks();
}
export async function loadServices(date: string): Promise<Bulletin[]> {
  const list = await publishedServices(db(), date);
  return list.length ? list : examples.loadServices(date);
}
