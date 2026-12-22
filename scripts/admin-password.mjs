// Set or change the admin password: npm run admin:password (this computer) or npm run admin:password -- --live (the real site).
// The password is typed here and only its hash is stored. Everyone signed in is signed out.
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
const password = await secret("Password (at least 12 characters, not shown): ");
const again = await secret("The same password again: ");
rl.close();
if (password.length < 12) { console.error("The password needs at least 12 characters."); process.exit(1); }
if (password !== again) { console.error("The two passwords are different."); process.exit(1); }

const { hash, salt } = await hashPassword(password);
const dir = mkdtempSync(join(tmpdir(), "ucc-admin-"));
try {
  const file = join(dir, "admin.sql");
  writeFileSync(file, `INSERT INTO admin (id, password_hash, password_salt, updated_at) VALUES (1, '${hash}', '${salt}', '${new Date().toISOString()}')
ON CONFLICT (id) DO UPDATE SET password_hash = excluded.password_hash, password_salt = excluded.password_salt, updated_at = excluded.updated_at;
DELETE FROM admin_sessions;\n`, { mode: 0o600 });
  const r = spawnSync("npx", ["wrangler", "d1", "execute", "ucc-website", live ? "--remote" : "--local", "--yes", "--file", file], { stdio: ["ignore", "ignore", "inherit"] });
  if (r.status) process.exit(r.status);
  console.log("Done. The new password works at /admin/.");
} finally { rmSync(dir, { recursive: true, force: true }); }
