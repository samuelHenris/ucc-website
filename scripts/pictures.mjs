// Before a Cloudflare build: every photo in the project at every size, as WebP, in .pictures/ (kept between
// builds, so only new or changed photos are made), and the list of them in src/data/pictures.json.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import sharp from "sharp";

const WIDTHS = JSON.parse(readFileSync("src/lib/picture-widths.ts", "utf8").match(/WIDTHS = (\[.*?\])/)[1]);
const out = ".pictures", list = {}, keep = new Set(), jobs = [];
mkdirSync(out, { recursive: true });
for (const dir of ["src/assets/photos", "src/assets/maps"]) for (const file of readdirSync(dir)) {
  const name = file.split(".")[0], data = readFileSync(`${dir}/${file}`);
  if (list[name]) throw new Error(`Two photos are called ${name}`);
  const { width } = await sharp(data).metadata();
  const hash = createHash("sha256").update(data).digest("hex").slice(0, 8);
  const widths = [...new Set(WIDTHS.map((w) => Math.min(w, width)))];
  list[name] = { hash, widths };
  for (const w of widths) {
    const f = `${name}.${hash}-${w}.webp`;
    keep.add(f);
    if (!existsSync(`${out}/${f}`)) jobs.push(() => sharp(data).resize({ width: w }).webp({ quality: 80 }).toFile(`${out}/${f}`));
  }
}
const total = jobs.length;
await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length) await jobs.pop()(); }));
for (const f of readdirSync(out)) if (!keep.has(f)) rmSync(`${out}/${f}`);
mkdirSync("src/data", { recursive: true });
writeFileSync("src/data/pictures.json", JSON.stringify(list));
console.log(`Photos: ${Object.keys(list).length}, sizes made now: ${total}, in all: ${keep.size}`);
