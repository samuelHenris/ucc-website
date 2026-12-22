/** The gallery wall on the sign-in page: a different painting each visit. All public domain (sources in content/media.ts). */
import type { ImageMetadata } from "astro";
import breadButter from "../assets/gallery/dehooch-bread-butter.webp";
import whiteDoors from "../assets/gallery/hammershoi-white-doors.webp";
import scotland from "../assets/gallery/landscape.webp";
import gleaners from "../assets/gallery/millet-gleaners.webp";
import stBavo from "../assets/gallery/saenredam-st-bavo.webp";
import letterWriter from "../assets/gallery/terborch-woman-writing.webp";
import ladyWriting from "../assets/gallery/vermeer-lady-writing.webp";
import milkmaid from "../assets/gallery/vermeer-milkmaid.webp";

export interface Painting { id: string; src: ImageMetadata; title: string; by: string }

/** To hang another one: add it to scripts/sized-photos.mjs, run `npm run photos:sized`, and add a line here. */
export const PAINTINGS: Painting[] = [
  { id: "lady-writing", src: ladyWriting, title: "Lady Writing a Letter with Her Maid", by: "Johannes Vermeer, about 1670" },
  { id: "milkmaid", src: milkmaid, title: "The Milkmaid", by: "Johannes Vermeer, about 1658" },
  { id: "letter-writer", src: letterWriter, title: "Woman Writing a Letter", by: "Gerard ter Borch, about 1655" },
  { id: "bread-butter", src: breadButter, title: "A Woman Preparing Bread and Butter for a Boy", by: "Pieter de Hooch, about 1661–63" },
  { id: "st-bavo", src: stBavo, title: "The Interior of St Bavo, Haarlem", by: "Pieter Saenredam, 1636" },
  { id: "white-doors", src: whiteDoors, title: "White Doors", by: "Vilhelm Hammershøi, 1905" },
  { id: "gleaners", src: gleaners, title: "The Gleaners", by: "Jean-François Millet, 1857" },
  { id: "scotland", src: scotland, title: "Landscape in Scotland", by: "Gustave Doré, about 1878" },
];

/** Any painting except the one seen last. `random` is 0 up to 1. */
export function nextPainting(last: string | undefined, random = Math.random()): Painting {
  const others = PAINTINGS.filter((p) => p.id !== last);
  return others[Math.floor(random * others.length)]!;
}
