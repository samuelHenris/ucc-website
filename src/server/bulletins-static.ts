/** Bulletins for the GitHub Pages demo, which has no database: the examples in src/content/bulletin.ts. */
import { bulletins, bulletinWeeks } from "../content/bulletin";
import type { Bulletin } from "../content/schema";
import type { Week } from "../lib/bulletin-weeks";

export const loadWeeks = async (): Promise<Week[]> => bulletinWeeks.map((w) => ({ date: w.date, churches: w.services.map((s) => s.church) }));
export const loadServices = async (date: string): Promise<Bulletin[]> => bulletins.filter((b) => b.date === date).sort((a, b) => a.church.localeCompare(b.church));
