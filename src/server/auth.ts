/** Password sign-in for /admin/. Web Crypto only, so it runs in Workers and in Node. */
import type { Db } from "./db";
import { hashPassword, toB64 } from "./password.js";

export { hashPassword };

const enc = new TextEncoder();
const SESSION_DAYS = 14;
const WINDOW_MIN = 15;
const MAX_PER_IP = 5;
// High, so someone guessing from many addresses is slowed without easily locking the church out.
const MAX_EVERYWHERE = 100;

const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const minutesFrom = (d: Date, min: number) => new Date(d.getTime() + min * 60_000).toISOString();

const sameText = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};
const tokenHash = async (t: string) => toB64(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(t))));

export type LoginResult = { ok: true; token: string; maxAge: number } | { ok: false; reason: "wrong" | "wait" };

export async function login(db: Db, password: string, ip: string, now = new Date()): Promise<LoginResult> {
  const at = now.toISOString();
  await db.prepare("DELETE FROM login_attempts WHERE at < ?").bind(minutesFrom(now, -24 * 60)).run();
  // The attempt is counted first and removed on success, so many tries at once are limited too.
  await db.prepare("INSERT INTO login_attempts (ip, at) VALUES (?, ?)").bind(ip, at).run();
  const tries = await db.prepare("SELECT SUM(ip = ?) AS here, COUNT(*) AS everywhere FROM login_attempts WHERE at > ?").bind(ip, minutesFrom(now, -WINDOW_MIN)).first<{ here: number; everywhere: number }>();
  if (tries && (tries.here > MAX_PER_IP || tries.everywhere > MAX_EVERYWHERE)) return { ok: false, reason: "wait" };

  const admin = await db.prepare("SELECT password_hash, password_salt FROM admin WHERE id = 1").first<{ password_hash: string; password_salt: string }>();
  if (!admin) return { ok: false, reason: "wrong" };
  const { hash } = await hashPassword(password.slice(0, 500), fromB64(admin.password_salt));
  if (!sameText(hash, admin.password_hash)) return { ok: false, reason: "wrong" };

  await db.prepare("DELETE FROM login_attempts WHERE ip = ?").bind(ip).run();
  await db.prepare("DELETE FROM admin_sessions WHERE expires_at < ?").bind(at).run();
  const token = toB64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  await db.prepare("INSERT INTO admin_sessions (token_hash, expires_at) VALUES (?, ?)").bind(await tokenHash(token), minutesFrom(now, SESSION_DAYS * 24 * 60)).run();
  return { ok: true, token, maxAge: SESSION_DAYS * 24 * 3600 };
}

export async function isSignedIn(db: Db, token: string | undefined, now = new Date()): Promise<boolean> {
  if (!token) return false;
  return !!(await db.prepare("SELECT 1 AS yes FROM admin_sessions WHERE token_hash = ? AND expires_at > ?").bind(await tokenHash(token), now.toISOString()).first());
}

export async function logout(db: Db, token: string | undefined) {
  if (token) await db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(await tokenHash(token)).run();
}
