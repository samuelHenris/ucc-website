// Fixed-size copies of the photos on pages the Cloudflare Worker builds live (the bulletin): Astro only
// resizes photos while building. Run `npm run photos:sized` after changing one of these photos.
import sharp from "sharp";
const photos = [["dore-ezra-law", 900, 60], ["dore-jonah-nineveh", 900, 60], ["candles", 900, 80], ["creation-of-light", 1280, 55]];
for (const [name, width, quality] of photos) {
  const { size } = await sharp(`src/assets/photos/${name}.jpg`).resize({ width, withoutEnlargement: true }).webp({ quality }).toFile(`src/assets/sized/${name}.webp`);
  console.log(name, Math.round(size / 1024) + " KB");
}

// The paintings that take turns on the admin's sign-in page (src/admin/gallery.ts), up to 1100px either way.
for (const name of ["vermeer-lady-writing", "vermeer-milkmaid", "terborch-woman-writing", "dehooch-bread-butter", "saenredam-st-bavo", "hammershoi-white-doors", "millet-gleaners", "landscape"]) {
  const { size } = await sharp(`src/assets/photos/${name}.jpg`).resize({ width: 1100, height: 1100, fit: "inside" }).webp({ quality: 78 }).toFile(`src/assets/gallery/${name}.webp`);
  console.log("gallery", name, Math.round(size / 1024) + " KB");
}
