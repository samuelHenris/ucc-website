// Fixed-size copies of the photos on pages the Cloudflare Worker builds live (the bulletin): Astro only
// resizes photos while building. Run `npm run photos:sized` after changing one of these photos.
import sharp from "sharp";
const photos = [["dore-ezra-law", 900, 60], ["dore-jonah-nineveh", 900, 60], ["candles", 900, 80], ["creation-of-light", 1280, 55]];
for (const [name, width, quality] of photos) {
  const { size } = await sharp(`src/assets/photos/${name}.jpg`).resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(`src/assets/sized/${name}.webp`);
  console.log(name, Math.round(size / 1024) + " KB");
}
