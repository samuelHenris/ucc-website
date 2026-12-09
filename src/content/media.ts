import type { ImageMetadata } from "astro";
import baptism from "../assets/photos/baptism.jpg";
import breakfast from "../assets/photos/breakfast.jpg";
import candles from "../assets/photos/candles.jpg";
import daniel from "../assets/photos/daniel.jpg";
import espooService from "../assets/photos/espoo-service.jpg";
import helsinkiService from "../assets/photos/helsinki-service.jpg";
import landscape from "../assets/photos/landscape.jpg";
import lifegroup from "../assets/photos/lifegroup.jpg";
import miriam from "../assets/photos/miriam.jpg";
import motherChild from "../assets/photos/mother-child.jpg";
import sean from "../assets/photos/sean.jpg";
import seurasaari from "../assets/photos/seurasaari.jpg";
import shaun from "../assets/photos/shaun.jpg";
import study from "../assets/photos/study.jpg";
import youth from "../assets/photos/youth.jpg";
import type { MediaId } from "./schema";

/** Every image on the site, by id. Phase 2 moves these to R2 with one row per item. */
/** Licence credit for a photo that asks to be credited. */
export interface Credit { title: string; href: string; author: string; license: string; licenseHref: string }

export const media: Record<MediaId, { src: ImageMetadata; alt: string; credit?: Credit }> = {
  helsinkiService: { src: helsinkiService, alt: "The congregation standing during a Sunday service at UCC Helsinki" },
  espooService: { src: espooService, alt: "People gathered for a Sunday service at UCC Espoo" },
  youth: { src: youth, alt: "The UCC youth group smiling together" },
  baptism: { src: baptism, alt: "A joyful outdoor baptism with the congregation watching" },
  lifegroup: { src: lifegroup, alt: "Young adults relaxing on sofas with Bibles" },
  breakfast: { src: breakfast, alt: "Pancakes and hot drinks on a breakfast table" },
  study: { src: study, alt: "A small group reading the Bible together around a table" },
  seurasaari: {
    src: seurasaari,
    alt: "Soft white clouds over a calm bay by the Seurasaari bridge in Helsinki",
    credit: {
      title: "Kaunis maisema Seurasaaren sillalta",
      href: "https://commons.wikimedia.org/wiki/File:Kaunis_maisema_seurasaaren_sillalta.jpg",
      author: "JKorpimies",
      license: "CC BY-SA 4.0",
      licenseHref: "https://creativecommons.org/licenses/by-sa/4.0/",
    },
  },
  landscape: { src: landscape, alt: "Landscape in Scotland by Gustave Doré: light breaking through clouds over a highland valley" },
  candles: { src: candles, alt: "Lit candles in brass candlesticks" },
  motherChild: { src: motherChild, alt: "A mother and her young child" },
  shaun: { src: shaun, alt: "Shaun Rossi" },
  daniel: { src: daniel, alt: "Daniel Ottoson" },
  miriam: { src: miriam, alt: "Miriam Brown" },
  sean: { src: sean, alt: "Sean de Villiers" },
};
