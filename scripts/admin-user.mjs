// Add an admin or change their password: npm run admin:user (this computer) or npm run admin:user -- --live (the real site).
// The password is typed here and only its hash is stored. Any open sessions for that email are signed out.
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hashPassword } from "../src/server/password.js";

const live = process.argv.includes("--live");
let hide = false;
const output = new Writable({ write(chunk, _enc, done) { if (!hide) process.stdout.write(chunk); done(); } });
const rl = createInterface({ input: process.stdin, output, terminal: true });
const secret = async (q) => { process.stdout.write(q); hide = true; const a = await rl.question(""); hide = false; process.stdout.write("\n"); return a; };

console.log(live ? "This changes the REAL site." : "This changes the copy on this computer only.");
const email = (await rl.question("Email: ")).trim().toLowerCase();
const password = await secret("Password (at least 12 characters, not shown): ");
const again = await secret("The same password again: ");
rl.close();
if (!/^[^\s@']+@[^\s@']+\.[^\s@']+$/.test(email)) { console.error("That is not an email address."); process.exit(1); }
if (password.length < 12) { console.error("The password needs at least 12 characters."); process.exit(1); }
if (password !== again) { console.error("The two passwords are different."); process.exit(1); }

const { hash, salt } = await hashPassword(password);
const dir = mkdtempSync(join(tmpdir(), "ucc-admin-"));
try {
  const file = join(dir, "admin.sql");
  writeFileSync(file, `INSERT INTO admins (email, password_hash, password_salt, created_at) VALUES ('${email}', '${hash}', '${salt}', '${new Date().toISOString()}')
ON CONFLICT (email) DO UPDATE SET password_hash = excluded.password_hash, password_salt = excluded.password_salt;
DELETE FROM admin_sessions WHERE email = '${email}';\n`, { mode: 0o600 });
  const r = spawnSync("npx", ["wrangler", "d1", "execute", "ucc-website", live ? "--remote" : "--local", "--yes", "--file", file], { stdio: ["ignore", "ignore", "inherit"] });
  if (r.status) process.exit(r.status);
  console.log(`Done. ${email} can sign in at /admin/.`);
} finally { rmSync(dir, { recursive: true, force: true }); }
