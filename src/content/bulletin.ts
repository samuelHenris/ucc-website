import { z } from "zod";
import type { ImageMetadata } from "astro";
import { bulletinSchema, type Bulletin } from "./schema";

/**
 * The digital bulletin: one entry per service, newest first.
 * Each week add the new Sunday at the top (one for Espoo and one for Helsinki,
 * or one with church "both" for a combined service). Older weeks stay as past bulletins.
 *
 * EXAMPLE CONTENT: the order of worship, sermons, questions and prayer points below
 * show how it works; the church fills in the real ones each week.
 * Song words are only for songs in the public domain (or covered by the church's licence).
 */

const OCOME = `O come, all ye faithful,
joyful and triumphant,
O come ye, O come ye to Bethlehem;
come and behold him,
born the King of angels:
O come, let us adore him,
O come, let us adore him,
O come, let us adore him,
Christ the Lord.

Sing, choirs of angels,
sing in exultation;
sing, all ye citizens of heaven above:
glory to God
in the highest:
O come, let us adore him,
O come, let us adore him,
O come, let us adore him,
Christ the Lord.`;

const HARK = `Hark! the herald angels sing,
“Glory to the newborn King;
peace on earth, and mercy mild,
God and sinners reconciled!”
Joyful, all ye nations, rise,
join the triumph of the skies;
with th’angelic host proclaim,
“Christ is born in Bethlehem!”
Hark! the herald angels sing,
“Glory to the newborn King!”

Hail the heaven-born Prince of Peace!
Hail the Sun of Righteousness!
Light and life to all he brings,
risen with healing in his wings.
Mild he lays his glory by,
born that man no more may die,
born to raise the sons of earth,
born to give them second birth.
Hark! the herald angels sing,
“Glory to the newborn King!”`;

const JOY = `Joy to the world! the Lord is come;
let earth receive her King;
let every heart prepare him room,
and heaven and nature sing,
and heaven and nature sing,
and heaven, and heaven and nature sing.

He rules the world with truth and grace,
and makes the nations prove
the glories of his righteousness,
and wonders of his love,
and wonders of his love,
and wonders, wonders of his love.`;

const EMMANUEL = `O come, O come, Emmanuel,
and ransom captive Israel,
that mourns in lonely exile here
until the Son of God appear.
Rejoice! Rejoice! Emmanuel
shall come to thee, O Israel.

O come, thou Dayspring, come and cheer
our spirits by thine advent here;
disperse the gloomy clouds of night,
and death’s dark shadows put to flight.
Rejoice! Rejoice! Emmanuel
shall come to thee, O Israel.`;

const LONGEXPECTED = `Come, thou long-expected Jesus,
born to set thy people free;
from our fears and sins release us,
let us find our rest in thee.
Israel’s strength and consolation,
hope of all the earth thou art;
dear desire of every nation,
joy of every longing heart.

Born thy people to deliver,
born a child and yet a King,
born to reign in us for ever,
now thy gracious kingdom bring.
By thine own eternal Spirit
rule in all our hearts alone;
by thine all-sufficient merit,
raise us to thy glorious throne.`;

const advent2 = (church: "espoo" | "helsinki"): Bulletin => ({
  date: "2026-12-06",
  church,
  time: church === "espoo" ? "10:30" : "16:00",
  place: church === "espoo" ? "Espoo Christian School, Matinkylä" : "Annankatu 7, Helsinki",
  welcome: "Welcome to UCC. We are glad you are here.",
  series: "The Gospel of Luke",
  sermon: { title: "Nothing will be impossible with God", passage: "Luke 1:26-38", preacher: church === "espoo" ? "Daniel Ottoson" : "Shaun Rossi" },
  order: [
    { kind: "part", title: "Call to worship", note: "Isaiah 9:2, 6", passage: "Isaiah 9:2,6" },
    { kind: "song", title: "O Come, O Come, Emmanuel", note: "Song", words: EMMANUEL },
    { kind: "part", title: "Confession and assurance", note: "1 John 1:8-9", passage: "1 John 1:8-9" },
    { kind: "reading", title: "Reading", note: "Luke 1:26-38", passage: "Luke 1:26-38" },
    { kind: "sermon", title: "Nothing will be impossible with God", note: "Luke 1:26-38" },
    { kind: "song", title: "Come, Thou Long-Expected Jesus", note: "Song", words: LONGEXPECTED },
    { kind: "part", title: "Benediction", note: "Numbers 6:24-26", passage: "Numbers 6:24-26" },
  ],
  questions: [
    "What did the angel tell Mary about who her son would be?",
    "How does Mary answer, and what can we learn from her?",
    "Where do you find it hard to believe that nothing is impossible with God?",
  ],
  prayer: [
    "For the families of the church as they prepare for Christmas.",
    "For those far from home this season.",
    "For the youth and their leaders.",
  ],
});

const data: Bulletin[] = [
  {
    date: "2026-12-13",
    church: "both",
    time: "10:30",
    title: "Combined Christmas Service",
    place: "Espoo Christian School, Matinkylä",
    welcome: "Both congregations together. Welcome!",
    series: "The Gospel of Luke",
    sermon: { title: "Good news of great joy", passage: "Luke 2:8-20", preacher: "Shaun Rossi" },
    order: [
      { kind: "part", title: "Call to worship", note: "Psalm 98:1-4", passage: "Psalm 98:1-4" },
      { kind: "song", title: "O Come, All Ye Faithful", note: "Song", words: OCOME },
      { kind: "part", title: "Confession and assurance", note: "1 John 1:8-9", passage: "1 John 1:8-9" },
      { kind: "song", title: "Hark! the Herald Angels Sing", note: "Song", words: HARK },
      { kind: "reading", title: "Reading", note: "Luke 2:8-20", passage: "Luke 2:8-20" },
      { kind: "sermon", title: "Good news of great joy", note: "Luke 2:8-20 · Shaun Rossi" },
      { kind: "song", title: "Joy to the World", note: "Song", words: JOY },
      { kind: "part", title: "Benediction", note: "Numbers 6:24-26", passage: "Numbers 6:24-26" },
    ],
    questions: [
      "Why do you think God announced the birth of his Son to shepherds first?",
      "What does the angel say the good news is, and who is it for?",
      "The shepherds went home glorifying and praising God. What would that look like for you this week?",
    ],
    prayer: [
      "For Carols by Candlelight next Sunday in Helsinki, and the friends we invite.",
      "For those who are lonely or grieving at Christmas.",
      "For our mission partners abroad.",
    ],
  },
  advent2("espoo"),
  advent2("helsinki"),
];

export const bulletins = z.array(bulletinSchema).parse(data).sort((a, b) => b.date.localeCompare(a.date));

/** All the Sundays, newest first, each with its service or services. */
export const bulletinWeeks = [...new Set(bulletins.map((b) => b.date))].map((date) => ({
  date,
  services: bulletins.filter((b) => b.date === date).sort((a, b) => a.church.localeCompare(b.church)),
}));

/** A link to read a passage (ESV online). */
export const passageUrl = (ref: string) => `https://www.esv.org/${encodeURIComponent(ref.replace(/\s+/g, "+")).replace(/%2B/g, "+")}/`;

export const PRAYER_FORM = "https://ucclife.churchcenter.com/people/forms/205370";
export const VISITOR_FORM = "https://ucclife.churchcenter.com/people/forms/205354";
export const PREVIOUS_SERMONS = "https://ucclife.fi/previous-sermons/";

/**
 * The welcome team shown on the bulletin's welcome card ("we'll look out for you after the service").
 * Leave a church's list empty and the card shows no faces. Add real people only, with their OK:
 * name, and a photo imported from src/assets (a round crop is made automatically). Up to three are shown.
 */
export interface Welcomer { name: string; photo?: ImageMetadata }
export const WELCOME_TEAM: Record<"espoo" | "helsinki", Welcomer[]> = {
  espoo: [],
  helsinki: [],
};
