import type { ImageMetadata } from "astro";
import advent from "../assets/photos/advent.jpg";
import baptism from "../assets/photos/baptism.jpg";
import baptismDay from "../assets/photos/baptism-day.jpg";
import courtyard from "../assets/photos/courtyard.jpg";
import uccBuilding from "../assets/photos/ucc-building.jpg";
import worshipCourtyard from "../assets/photos/worship-courtyard.jpg";
import bibles from "../assets/photos/bibles.jpg";
import sanctuary from "../assets/photos/sanctuary.jpg";
import bibleHand from "../assets/photos/bible-hand.jpg";
import worshipHands from "../assets/photos/worship-hands.jpg";
import stainedGlass from "../assets/photos/stained-glass.jpg";
import lutherStatue from "../assets/photos/luther-statue.jpg";
import paulEphesus from "../assets/photos/paul-ephesus.jpg";
import vermeerWriting from "../assets/photos/vermeer-lady-writing.jpg";
import milkmaid from "../assets/photos/vermeer-milkmaid.jpg";
import ezraLaw from "../assets/photos/dore-ezra-law.jpg";
import jonahNineveh from "../assets/photos/dore-jonah-nineveh.jpg";
import matinkylaMetro from "../assets/photos/matinkyla-metro.jpg";
import toolonlahtiStill from "../assets/photos/toolonlahti-still.jpg";
import letterWriter from "../assets/photos/terborch-woman-writing.jpg";
import breadButter from "../assets/photos/dehooch-bread-butter.jpg";
import whiteDoors from "../assets/photos/hammershoi-white-doors.jpg";
import stBavo from "../assets/photos/saenredam-st-bavo.jpg";
import gleaners from "../assets/photos/millet-gleaners.jpg";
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
import shaun from "../assets/photos/shaun.jpg";
import toolonlahti from "../assets/photos/toolonlahti.jpg";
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
  baptismDay: { src: baptismDay, alt: "A woman raises her arms in joy as she is baptised outdoors, with the congregation clapping around her" },
  worshipCourtyard: { src: worshipCourtyard, alt: "Musicians playing guitar, violin and cajón to the church gathered in a sunny courtyard" },
  uccBuilding: { src: uccBuilding, alt: "The church building, white with bright coloured stripes on its walls, under a blue sky" },
  courtyard: { src: courtyard, alt: "The church family talking together in the courtyard after a summer service" },
  lifegroup: { src: lifegroup, alt: "Young adults relaxing on sofas with Bibles" },
  breakfast: { src: breakfast, alt: "Pancakes and hot drinks on a breakfast table" },
  study: { src: study, alt: "A small group reading the Bible together around a table" },
  toolonlahti: { src: toolonlahti, alt: "Autumn trees around Töölönlahti bay in Helsinki, seen from the air" },
  landscape: { src: landscape, alt: "Landscape in Scotland by Gustave Doré: light breaking through clouds over a highland valley" },
  candles: { src: candles, alt: "Lit candles in brass candlesticks" },
  motherChild: { src: motherChild, alt: "A mother and her young child" },
  shaun: { src: shaun, alt: "Shaun Rossi" },
  daniel: { src: daniel, alt: "Daniel Ottoson" },
  miriam: { src: miriam, alt: "Miriam Brown" },
  sean: { src: sean, alt: "Sean de Villiers" },
  // Pexels 8674206 (free to use, no credit needed): the Ministries band.
  // Unsplash bJnndmmymW8 (Unsplash licence, no credit needed): placeholder for the About hero.
  sanctuary: { src: sanctuary, alt: "A church sanctuary seen from above, its pews full of people facing a cross at the front" },
  // Unsplash ya7-cLO2F0Q, 9zJcrli2WCU, gqTceVX5ZOs (Unsplash licence, no credit needed): placeholders for the About distinctives panels.
  bibleHand: { src: bibleHand, alt: "A hand resting on an open Bible, held outdoors" },
  worshipHands: { src: worshipHands, alt: "A congregation standing in worship, some with hands raised, a cross on the wall ahead" },
  stainedGlass: { src: stainedGlass, alt: "Three tall stained-glass windows glowing in red, green and blue" },
  // Pexels 29055951 (free to use, no credit needed): the Luther statue at St. Mary's Church, Berlin, for "Reformational".
  // Gustave Doré, "Paul at Ephesus" (1866), public domain (Wikimedia Commons, Paul_in_Ephesus_(89485605).jpg): the About hero.
  paulEphesus: { src: paulEphesus, alt: "Gustave Doré's engraving of the apostle Paul preaching at Ephesus while people burn their old books" },
  // Johannes Vermeer, "Lady Writing a Letter with Her Maid" (c. 1670), public domain
  // (Wikimedia Commons, DublinVermeer.jpg, National Gallery of Ireland scan; trimmed top and bottom). Was the Contact hero; kept for later use.
  // Johannes Vermeer, "The Milkmaid" (c. 1658), public domain (Wikimedia Commons, Johannes Vermeer - Het melkmeisje - Google Art Project.jpg). Was the Giving hero; kept for later use.
  milkmaid: { src: milkmaid, alt: "Vermeer's painting of a maid quietly pouring milk from a jug by a window" },
  // Pieter de Hooch, A Woman Preparing Bread and Butter for a Boy, about 1660-63, J. Paul Getty Museum (public domain).
  // Wikimedia Commons: "Hooch, Pieter de - A Woman Preparing Bread and Butter for a Boy - Google Art Project.jpg". The Giving hero.
  breadButter: { src: breadButter, alt: "Pieter de Hooch's painting of a mother preparing bread for her young son in a calm Dutch room, a sunny street through the open door" },
  // Gerard ter Borch, Woman Writing a Letter, about 1655, Mauritshuis, The Hague (public domain).
  // Wikimedia Commons: "Gerard ter Borch - Woman Writing a Letter - 797 - Mauritshuis.jpg" (trimmed top and bottom). The Contact hero.
  letterWriter: { src: letterWriter, alt: "Gerard ter Borch's painting of a young woman in a pink jacket bending over a table, writing a letter with a quill" },
  // Markus Säynevirta, "Matinkylä metro station (Nov 2017)", CC BY-SA 4.0, Wikimedia Commons. The UCC Espoo hero; credited on the page.
  // Gustave Doré, "Ezra Reads the Law to the People" (1866), public domain (Wikimedia Commons, 109.Ezra Reads the Law to the People.jpg). UCC Espoo, Join us live.
  ezraLaw: { src: ezraLaw, alt: "Gustave Doré's engraving of Ezra holding up the Law on the steps as the people gather to listen" },
  // Gustave Doré, "Jonah Preaches to the Ninevites" (1866), public domain (Wikimedia Commons, 138.Jonah Preaches to the Ninevites.jpg). UCC Helsinki, Join us live.
  jonahNineveh: { src: jonahNineveh, alt: "Gustave Doré's engraving of Jonah preaching from the steps as the people of Nineveh listen and kneel" },
  matinkylaMetro: { src: matinkylaMetro, alt: "The bright, curving platform hall of Matinkylä metro station with an orange train waiting" },
  // kallerna, "Töölönlahti 1.jpg", CC BY-SA 3.0, Wikimedia Commons. The UCC Helsinki hero; credited on the page.
  toolonlahtiStill: { src: toolonlahtiStill, alt: "Töölönlahti bay in central Helsinki on a still day, trees and buildings mirrored in the water" },
  // Pieter Saenredam, The Interior of St Bavo, Haarlem, 1636 (public domain). Wikimedia Commons: "Saenredam, Pieter Jansz. - The Interior of St. Bavo, Haarlem - Google Art Project.jpg"
  // Vilhelm Hammershøi, "White Doors" (1905), public domain (Wikimedia Commons). Announcements hero: our doors are open.
  whiteDoors: { src: whiteDoors, alt: "Vilhelm Hammershøi's painting of white doors standing open onto quiet, light-filled rooms" },
  stBavo: { src: stBavo, alt: "Pieter Saenredam's painting of the bright, whitewashed interior of St Bavo's church in Haarlem" },
  // Jean-François Millet, "The Gleaners" (1857), public domain (Wikimedia Commons, Jean-François Millet - Gleaners - Google Art Project 2.jpg): behind the Home ministries.
  gleaners: { src: gleaners, alt: "Millet's painting of three women gathering leftover grain in a golden harvest field" },
  vermeerWriting: { src: vermeerWriting, alt: "Vermeer's painting of a lady writing a letter at a table by a tall window while her maid waits" },
  lutherStatue: { src: lutherStatue, alt: "A bronze statue of Martin Luther holding a Bible, above the words \"Ein' feste Burg\" in gold" },
  bibles: { src: bibles, alt: "Three people reading Bibles together in wooden church pews" },
  advent: { src: advent, alt: "An Advent wreath of fir branches, wooden stars and red candles, one of them lit" },
};
