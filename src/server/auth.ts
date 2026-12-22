/** Password sign-in for /admin/. Web Crypto only, so it runs in Workers and in Node. */
import type { Db } from "./db";
import { hashPassword, toB64 } from "./password.js";

export { hashPassword };

const enc = new TextEncoder();
const SESSION_DAYS = 14;
const WINDOW_MIN = 15;
const MAX_PER_IP = 5;
const MAX_PER_EMAIL = 20;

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

export async function login(db: Db, emailIn: string, password: string, ip: string, now = new Date()): Promise<LoginResult> {
  const email = emailIn.trim().toLowerCase().slice(0, 200);
  const at = now.toISOString();
  await db.prepare("DELETE FROM login_attempts WHERE at < ?").bind(minutesFrom(now, -24 * 60)).run();
  // The attempt is counted first and removed on success, so many tries at once are limited too.
  await db.prepare("INSERT INTO login_attempts (email, ip, at) VALUES (?, ?, ?)").bind(email, ip, at).run();
  const tries = await db
    .prepare("SELECT SUM(ip = ?) AS by_ip, SUM(email = ?) AS by_email FROM login_attempts WHERE at > ?")
    .bind(ip, email, minutesFrom(now, -WINDOW_MIN))
    .first<{ by_ip: number; by_email: number }>();
  if (tries && (tries.by_ip > MAX_PER_IP || tries.by_email > MAX_PER_EMAIL)) return { ok: false, reason: "wait" };

  const admin = await db.prepare("SELECT password_hash, password_salt FROM admins WHERE email = ?").bind(email).first<{ password_hash: string; password_salt: string }>();
  // An unknown email does the same work, so the time taken does not give it away.
  const { hash } = await hashPassword(password.slice(0, 500), admin ? fromB64(admin.password_salt) : new Uint8Array(16));
  if (!admin || !sameText(hash, admin.password_hash)) return { ok: false, reason: "wrong" };

  await db.prepare("DELETE FROM login_attempts WHERE email = ? AND ip = ?").bind(email, ip).run();
  await db.prepare("DELETE FROM admin_sessions WHERE expires_at < ?").bind(at).run();
  const token = toB64(crypto.getRandomValues(new Uint8Array(32))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  await db.prepare("INSERT INTO admin_sessions (token_hash, email, expires_at) VALUES (?, ?, ?)").bind(await tokenHash(token), email, minutesFrom(now, SESSION_DAYS * 24 * 60)).run();
  return { ok: true, token, maxAge: SESSION_DAYS * 24 * 3600 };
}

export async function sessionEmail(db: Db, token: string | undefined, now = new Date()): Promise<string | null> {
  if (!token) return null;
  const row = await db.prepare("SELECT email FROM admin_sessions WHERE token_hash = ? AND expires_at > ?").bind(await tokenHash(token), now.toISOString()).first<{ email: string }>();
  return row?.email ?? null;
}

export async function logout(db: Db, token: string | undefined) {
  if (token) await db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?").bind(await tokenHash(token)).run();
}
