import { env } from "cloudflare:workers";
import type { Db } from "../server/db";

export const db = () => (env as unknown as { DB: Db }).DB;
/** Photos and PDFs the church has added (Cloudflare KV: free, and no card needed). */
export const photoStore = () => (env as unknown as { PHOTOS: { get(key: string, type: "stream"): Promise<ReadableStream | null>; put(key: string, value: ArrayBuffer): Promise<void>; delete(key: string): Promise<void> } }).PHOTOS;
export const COOKIE = "__Host-ucc_admin";

/** A real calendar date, "2026-12-27". */
export const isDate = (s: string | undefined): s is string =>
  !!s && /^20\d\d-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(`${s}T12:00:00Z`).toISOString().startsWith(s);

export const longDate = (iso: string, weekday = true) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { ...(weekday && { weekday: "long" }), day: "numeric", month: "long", timeZone: "UTC" });
