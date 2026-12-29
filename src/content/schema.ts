import { z } from "zod";
import { ICON_IDS } from "../lib/ministry-icons";

/** Ids of images in src/content/media.ts. */
export const mediaIdSchema = z.enum([
  "helsinkiService", "espooService", "youth", "baptism", "lifegroup", "breakfast",
  "study", "candles", "landscape", "toolonlahti", "motherChild", "shaun", "daniel", "miriam", "sean", "advent", "bibles", "baptismDay", "worshipCourtyard", "courtyard", "uccBuilding", "sanctuary", "bibleHand", "worshipHands", "stainedGlass", "lutherStatue", "paulEphesus", "vermeerWriting", "milkmaid", "gleaners", "breadButter", "letterWriter", "matinkylaMetro", "toolonlahtiStill", "ezraLaw", "jonahNineveh", "stBavo", "whiteDoors",
]);
export type MediaId = z.infer<typeof mediaIdSchema>;

/** Wording the church has not confirmed yet. */
const placeholder = <T extends z.ZodType>(inner: T) => z.object({ value: inner, placeholder: z.boolean() });

const link = z.object({ label: z.string().min(1), href: z.string().min(1) });
const churchSlug = z.enum(["espoo", "helsinki"]);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const time = z.string().regex(/^\d{2}:\d{2}$/);

/** A page of the site, another website, or a PDF the church added (lib/links.ts). */
export const linkSchema = z.object({ label: z.string().min(1), href: z.string().min(1), /** Of a PDF, in bytes. */ size: z.number().int().positive().optional(), /** Width and height of each page's picture. */ pages: z.array(z.tuple([z.number().int().positive(), z.number().int().positive()])).optional() });

export const eventSchema = z.object({
  name: z.string().min(1),
  date: isoDate,
  start: time.optional(),
  end: time.optional(),
  place: z.string().min(1),
  church: z.enum(["espoo", "helsinki", "both"]),
  /** Photo for the event card; staff add one when posting. */
  image: mediaIdSchema.optional(),
  /** Staff tick "Feature on Home" to make this the big card. */
  featured: z.boolean().optional(),
  /** The ministry it belongs to: it is then listed on that ministry's page too. */
  ministry: z.string().optional(),
  /** Keeps the address of its page when the name or date changes. The site's first events have none: their address is their name. */
  id: z.string().regex(/^[a-z0-9]{5}$/).optional(),
  /** One or two sentences, for the pop-up, Announcements and the top of its page. */
  text: z.string().optional(),
  /** The paragraphs on its page. */
  about: z.array(z.string().min(1)).optional(),
  /** Short practical points on its page, e.g. "Children are welcome". */
  notes: z.array(z.string().min(1)).optional(),
  /** Links and files, until its day has passed. */
  links: z.array(linkSchema).max(5).optional(),
  /** Who to write to with questions. */
  email: z.string().email().optional(),
  /** Pops up once for each visitor, with a strip above the menu, until its day has passed. The soonest one shows. */
  popup: z.boolean().optional(),
  /** True while the words are examples for the church to replace. */
  example: z.boolean().optional(),
});
export type Event = z.infer<typeof eventSchema>;

/** A standing notice on /announcements/ and in the bulletin, e.g. "Friday Night Youth". Events belong in `events`. */
export const noticeSchema = z.object({
  title: z.string().min(1),
  text: z.string().min(1),
  /** How the time reads, e.g. "Every Friday". */
  when: z.string().min(1),
  /** The last day it shows. Leave out for notices that stay. */
  until: isoDate.optional(),
  church: z.enum(["both", "espoo", "helsinki"]),
  links: z.array(linkSchema).max(5),
});
export type Notice = z.infer<typeof noticeSchema>;

export const churchSchema = z.object({
  slug: churchSlug,
  name: z.string().min(1),
  tagline: z.string().min(1),
  subtitle: z.string().min(1),
  about: z.array(z.string().min(1)).min(1),
  cardText: z.string().min(1),
  heroImage: mediaIdSchema,
  /** Optional looping hero video under public/videos/. */
  heroVideo: z.string().regex(/^\/videos\/[\w-]+\.mp4$/).optional(),
  cardImage: mediaIdSchema,
  /** Home "Our churches" map: where on the metro line, and three first-visit details. */
  map: z.object({
    area: z.string().min(1),
    stop: z.string().min(1),
    firstVisit: z.array(z.object({ icon: z.enum(["metro", "kids", "coffee", "shoes"]), text: z.string().min(1) })).length(3),
  }),
  welcomeImage: mediaIdSchema,
  welcomeVideo: z.string().optional(),
  service: z.object({
    day: z.string().min(1),
    time,
    venue: z.string().optional(),
    address: z.string().min(1),
    directions: z.array(z.string().min(1)),
    /** Map position of the venue (latitude, longitude), for the map on Contact. */
    geo: z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) }).optional(),
  }),
  /** Slugs of the ministries in src/content/ministries.ts, in order: shown as round photos, four to a row, each opening its page. */
  ministries: z.array(z.string().min(1)).min(1),
  /** The faces on the bulletin's "First time at UCC?" card; the first three show. Real people only, with their OK. Left out, the church's staff show. */
  welcomeTeam: z.object({
    /** Under the names, e.g. "from the welcome team". */
    note: z.string(),
    people: z.array(z.object({ name: z.string().min(1), photo: mediaIdSchema.optional(), focus: z.string().optional() })),
  }).optional(),
  /** Words for the church page itself. */
  page: z.object({
    /** Italic line beside the About header. */
    aboutLine: z.string().min(1),
    /** Italic line on the photo at the top; left out, the church's tagline. */
    line: z.string().min(1).optional(),
    /** Where to keep the eye in the photo at the top, as CSS object-position. */
    heroFocus: z.string().optional(),
    /** Larger italic opening sentence above the About text. */
    lead: z.string().min(1),
    /** Third line of the About facts: how to get there. */
    getHere: z.object({ title: z.string().min(1), note: z.string().min(1) }),
    /** "Your first visit": the round photo and the numbered steps. */
    visitImage: mediaIdSchema,
    visit: z.array(z.object({ title: z.string().min(1), note: z.string() })).min(3).max(5),
    /** The picture beside "Sunday Service" in the Join us live band. */
    liveImage: mediaIdSchema,
    /** Where to keep the eye when that picture is cropped, as CSS object-position. */
    liveFocus: z.string().optional(),
    /** Credit for the photo at the top, as its licence asks: shown small at the foot of the page. */
    heroCredit: z.object({ title: z.string().min(1), author: z.string().min(1), license: z.string().min(1), licenseUrl: z.url(), source: z.url() }).optional(),
  }),
});
export type Church = z.infer<typeof churchSchema>;

const audience = z.enum(["both", "espoo", "helsinki"]);
const slug = z.string().regex(/^[a-z0-9-]+$/);

/** One ministry and its own page at /ministries/<slug>/. */
export const ministrySchema = z.object({
  slug,
  name: z.string().min(1),
  church: audience,
  /** Photo at the top of its page and in its circle on the church pages. */
  image: mediaIdSchema,
  focus: z.string().optional(),
  /** Short "when", shown under its name on the church pages. */
  when: z.string().min(1),
  /** One sentence, shown under its name on the church pages. */
  short: z.string().min(1),
  /** Italic line on the right of the hero. */
  line: z.string().min(1),
  /** Italic line beside the About header. */
  aboutLine: z.string().min(1),
  lead: z.string().min(1),
  about: z.array(z.string().min(1)).min(1),
  facts: z.array(z.object({ label: z.string().min(1), value: z.string().min(1), note: z.string().optional() })).min(2).max(5),
  /** The button under the text. */
  action: z.object({ label: z.string().min(1), href: z.string().min(1) }),
  /** The staff member who coordinates it: a personId from about.leadership; links to their bio. */
  coordinator: z.string().min(1).optional(),
  /** True while the words are examples the church still has to write. */
  placeholder: z.boolean(),
  /** The church added it in the admin. */
  added: z.boolean().optional(),
});
export type Ministry = z.infer<typeof ministrySchema>;

export const siteSchema = z.object({
  /** Every ministry with a page of its own, in the order of the Ministries page. */
  ministryPages: z.array(ministrySchema),
  site: z.object({
    name: z.string().min(1),
    tagline: placeholder(z.string().min(1)),
    subtitle: z.string().min(1),
    copyright: z.string().min(1),
    social: z.object({ instagram: z.url(), facebook: z.url() }),
    /** The bulletin page on this site. */
    bulletinUrl: z.string().min(1),
    /** Where "Watch live" goes: the livestream. */
    liveUrl: z.url(),
    nav: z.array(link),
    /** The full-screen menu. `stack: true` puts a heading under the one before it, in the same column. */
    menu: z.array(link.extend({ children: z.array(link).optional(), stack: z.boolean().optional() })),
    footer: z.array(link),
  }),
  homeHeroImage: mediaIdSchema,
  /** Home slideshow: photos that fade one to the next. The first should match homeHeroImage. */
  homeHeroSlides: z.array(z.object({ image: mediaIdSchema, focus: z.string().optional() })).min(2).optional(),
  /** Looping Home background video under public/, e.g. "/videos/home.mp4". The photo shows until it loads. */
  homeHeroVideo: z.string().regex(/^\/videos\/[\w-]+\.mp4$/).optional(),
  /** The photo beside the Upcoming Events list: change it with the season. */
  eventsImage: mediaIdSchema,
  mission: placeholder(z.object({
    statement: z.string().min(1),
    /** Places of the highlighted words (lib/marks.ts), once the admin has chosen; before that, the names of the three points. */
    marks: z.array(z.number().int().min(0)).optional(),
    reference: z.string().optional(),
    /** Christ, Community, Creation: a short line, with longer text behind "Read more". */
    points: z.array(z.object({ title: z.string().min(1), short: z.string().min(1), long: z.string().min(1) })).length(3),
  })),
  /** "Who we are" on Home: three overlapping circles (Christ, Community, Creation) with "United" where they meet. */
  whoWeAre: z.object({
    label: z.string().min(1),
    lead: z.string().min(1),
    centre: z.string().min(1),
    items: z.array(z.object({
      icon: z.enum(["word", "people", "globe"]),
      title: z.string().min(1),
      tagline: z.string().min(1),
      heading: z.string().min(1),
      text: z.string().min(1),
    })).length(3),
  }),
  /** "Life at UCC" photo ring on Home. */
  gallery: z.object({
    eyebrow: z.string().min(1),
    title: z.string().min(1),
    intro: z.string().min(1),
    photos: z.array(z.object({ image: mediaIdSchema, title: z.string().min(1), note: z.string().optional() })).min(6),
  }),
  /** Home "Ministries" band: a photo behind round icons, each opening its ministry's page if it has one. */
  ministries: z.object({
    image: mediaIdSchema,
    items: z.array(z.object({
      label: z.string().min(1),
      icon: z.enum(ICON_IDS),
      href: z.string().optional(),
      /** Photo that fades into the circle on hover or tap. Without one the circle turns navy. */
      image: mediaIdSchema.optional(),
      /** Short "when", shown inside the circle on hover (e.g. "Fridays"). */
      when: z.string().optional(),
    })).min(1),
    /** A verse under the section title. */
    verse: z.object({ text: z.string().min(1), ref: z.string().min(1) }).optional(),
  }),
  /** Home section that shows both churches on one metro line. */
  churchesSection: z.object({
    eyebrow: z.string().min(1), title: z.string().min(1), metroNote: z.string().min(1),
    /** Metro stations between the two churches, west to east. */
    stopsBetween: z.array(z.string().min(1)),
  }),
  churches: z.array(churchSchema).length(2),
  events: z.array(eventSchema),
  announcements: z.object({
    image: mediaIdSchema,
    focus: z.string().optional(),
    /** Italic line on the photo. */
    line: z.string().min(1),
    /** Italic line beside "What’s on". */
    series: z.string(),
    /** Notices without a date of their own. Coming events are listed above them by themselves. */
    notices: z.array(noticeSchema),
  }),
  recurring: z.array(z.object({ name: z.string().min(1), when: z.string().min(1), place: z.string().min(1) })),
  about: z.object({
    /** Big headline at the top of About: plain text, the middle part set in italic. */
    headline: z.tuple([z.string(), z.string().min(1), z.string()]),
    history: z.object({
      intro: z.string().min(1),
      timeline: z.array(z.object({ year: z.string().min(4), title: z.string().min(1).optional(), text: z.string().min(1) })).min(1),
    }),
    distinctives: z.array(z.object({
      title: z.string().min(1),
      short: z.string().min(1),
      long: z.string().min(1).optional(),
      icon: z.enum(["book", "cross", "scroll", "globe"]),
      image: mediaIdSchema,
    })),
    beliefs: z.object({
      intro: z.string().min(1),
      articles: z.array(z.object({ title: z.string().min(1), paragraphs: z.array(z.string().min(1)).min(1), refs: z.string().min(1) })).length(9),
      /** One-line versions for the About page; the full articles live on /beliefs/. */
      summary: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })).min(5).max(7),
    }),
    family: z.object({ intro: z.string().min(1), unitedBy: z.array(z.string().min(1)) }),
    leadership: z.array(z.object({
      /** Set when it differs from the name: it stays when the name changes (see lib/person.ts). */
      id: z.string().optional(),
      name: z.string().min(1),
      role: z.string().min(1),
      congregation: z.string().optional(),
      image: mediaIdSchema.optional(),
      /** The part of the photo that stays in view. */
      focus: z.string().optional(),
      /** Shown under "Our leaders" on the About page (with a photo); everyone is on the Senior Pastor page. */
      onAbout: z.boolean().optional(),
      email: z.email().optional(),
      /** A short bio, word for word from ucclife.fi/staff; shown when someone opens the person on the Senior Pastor page. */
      bio: z.string().min(1).optional(),
    })),
    visitors: z.array(z.object({ title: z.string().min(1), text: z.string().min(1) })),
  }),
  /** The Senior Pastor page: his photo and bio (words from ucclife.fi/staff), then how UCC is led,
      from the Senior Pastor down to those serving. People are looked up in about.leadership by personId. */
  pastor: z.object({
    /** The pastor's own entry in about.leadership. */
    id: z.string().min(1),
    name: z.string().min(1),
    image: mediaIdSchema,
    focus: z.string().optional(),
    kicker: z.string().min(1),
    line: z.string().min(1),
    bio: z.array(z.string().min(1)).min(1),
    facts: z.array(z.object({ label: z.string().min(1), value: z.string().min(1) })).max(4),
    write: z.object({ label: z.string().min(1), href: z.string().min(1) }),
    /** A Bible verse on a navy band between the bio and the leadership; the church chooses it. */
    verse: placeholder(z.object({ text: z.string().min(1), ref: z.string().min(1) })).optional(),
    tiers: z.array(z.object({
      label: z.string().min(1),
      people: z.array(z.string().min(1)),
      /** Teams listed under a tier; placeholder until the church sends the real list. */
      teams: placeholder(z.array(z.string().min(1))).optional(),
    })).min(2),
  }),
  giving: z.object({
    accountName: z.string().min(1),
    iban: z.string().regex(/^FI\d{2}( \d{4}){3} \d{2}$/),
    permit: z.string().min(1),
    mobilePayNote: z.string().min(1),
    cashNote: z.string().min(1),
    /** A Bible verse set large at the top of the page. */
    verse: z.object({ text: z.string().min(1), ref: z.string().min(1) }).optional(),
  }),
  contact: z.object({
    emails: z.array(z.object({ label: z.string().min(1), address: z.email() })).min(1),
    /** Where the contact form posts its messages: the admin panel's inbox. Empty until the admin panel exists. */
    formEndpoint: z.url().optional(),
  }),
});
export type SiteContent = z.infer<typeof siteSchema>;



const worshipItem = z.object({
  title: z.string().min(1),
  /** Small line under it: a Bible reference, "Song", the preacher. */
  note: z.string().optional(),
  kind: z.enum(["part", "song", "reading", "sermon"]),
  /** Words of a song, verse by verse (verses split by a blank line). Only for songs the church may print. */
  words: z.string().optional(),
  /** A Bible passage to open, e.g. "Luke 2:8-20". */
  passage: z.string().optional(),
});

/** One Sunday's bulletin. Add a new one each week at the top of src/content/bulletin.ts. */
export const bulletinSchema = z.object({
  date: isoDate,
  /** Which congregation's service; "both" for a combined service. */
  church: audience,
  time,
  /** The service's name at the top, e.g. "Combined Christmas Service". Leave out for "Sunday Service". */
  title: z.string().min(1).optional(),
  /** "Building, Area": the part before the last comma is shown large, the rest small beside Directions. */
  place: z.string().min(1),
  /** One short line under the name. */
  welcome: z.string().min(1),
  series: z.string().min(1).optional(),
  sermon: z.object({ title: z.string().min(1), passage: z.string().min(1).optional(), preacher: z.string().min(1).optional() }),
  /** That Sunday's own stream. Left out, "Watch live" goes to the usual livestream page. */
  liveUrl: z.url({ protocol: /^https$/ }).optional(),
  /** The picture behind the top of this bulletin (a photo of the project or one the church added). Left out, the church's "Watch live" picture. */
  picture: z.object({ photo: z.string().min(1), focus: z.string().optional() }).optional(),
  order: z.array(worshipItem).min(1),
  /** Life Group study questions for the week. */
  questions: z.array(z.string().min(1)).default([]),
  prayer: z.array(z.string().min(1)).default([]),
});
export type Bulletin = z.infer<typeof bulletinSchema>;

/** Dotted paths of every field still marked as placeholder wording. */
export function placeholderReport(c: SiteContent): string[] {
  const out: string[] = [];
  const walk = (node: unknown, path: string) => {
    if (node && typeof node === "object") {
      if ("placeholder" in node && "value" in node) {
        if ((node as { placeholder: boolean }).placeholder) out.push(path);
        return;
      }
      for (const [k, v] of Object.entries(node)) walk(v, path ? `${path}.${k}` : k);
    }
  };
  walk(c, "");
  return out;
}
