import type { ImageMetadata } from "astro";
import candles from "../assets/sized/candles.webp";
import creationOfLight from "../assets/sized/creation-of-light.webp";
import ezraLaw from "../assets/sized/dore-ezra-law.webp";
import jonahNineveh from "../assets/sized/dore-jonah-nineveh.webp";
import type { MediaId } from "./schema";

/** Ready-sized photos for pages built live by the Worker (see scripts/sized-photos.mjs). */
export const sized: Partial<Record<MediaId, ImageMetadata>> = { candles, ezraLaw, jonahNineveh };
export const footerBackdrop = creationOfLight;

export function sizedSrc(id: MediaId): string {
  const img = sized[id];
  if (!img) throw new Error(`Photo "${id}" needs a ready-sized copy: add it to scripts/sized-photos.mjs and src/content/sized.ts`);
  return img.src;
}
