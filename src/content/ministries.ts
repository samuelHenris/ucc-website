import { z } from "zod";
import { ministrySchema, type Ministry } from "./schema";

/**
 * Every ministry, each with its own page at /ministries/<slug>/.
 * Facts (times, places, the book being read) come from ucclife.fi, December 2026.
 * Where `placeholder: true`, the longer words are examples for the church to rewrite.
 * Coordinators follow the staff roles on ucclife.fi/staff (youth, music, missions); the others are not known yet.
 */
const CONTACT = "/contact/#write";
const PRAYER_FORM = "https://ucclife.churchcenter.com/people/forms/205370";

const data: Ministry[] = [
  {
    slug: "children",
    name: "Children",
    church: "both",
    image: "courtyard",
    focus: "center 60%",
    when: "Sundays, during the sermon",
    short: "Sunday school for children from age 3, while the adults hear the sermon.",
    line: "Sunday school while the grown-ups hear the sermon.",
    aboutLine: "Learning the Bible from the very start.",
    lead: "Children are a gift to the whole church, and we love to see them in the service with us.",
    about: [
      "Children begin the service with their families. Before the sermon they go to their Sunday school classes, where teachers open the same Bible with them at their own level.",
      "In Espoo there are classes from age 3. In Helsinki there is a nursery for little ones and a Sunday school class.",
    ],
    facts: [
      { label: "When", value: "Every Sunday", note: "During the sermon" },
      { label: "Where", value: "Both congregations", note: "Espoo 10:30, Helsinki 16:00" },
      { label: "Who", value: "Children from age 3", note: "Nursery for the youngest in Helsinki" },
    ],
    action: { label: "Ask about Sunday school", href: CONTACT },
    placeholder: true,
  },
  {
    slug: "youth",
    name: "Youth",
    church: "both",
    image: "youth",
    when: "Fridays",
    short: "Friday nights for teens every week and pre-teens every other week.",
    line: "Friday nights of Bible study and friendship.",
    aboutLine: "For pre-teens and teens.",
    lead: "Friday Night Youth is a place for young people to open the Bible, ask real questions and have fun together.",
    about: [
      "Teens in grades 7 to 12 meet every Friday. Pre-teens in grades 3 to 6 meet every other Friday. The evening includes a Bible study from 18:10 to 19:00.",
      "For details and dates, contact the youth coordinator.",
    ],
    facts: [
      { label: "When", value: "Fridays", note: "Bible study 18:10–19:00" },
      { label: "Where", value: "The UCC offices", note: "Espoo" },
      { label: "Who", value: "Grades 7–12 every week", note: "Grades 3–6 every other week" },
    ],
    action: { label: "Contact the youth coordinator", href: CONTACT },
    coordinator: "Oliver Salonen",
    placeholder: false,
  },
  {
    slug: "young-adults",
    name: "Young Adults",
    church: "both",
    image: "lifegroup",
    focus: "center 45%",
    when: "Wednesdays, 18:00",
    short: "Wednesday evenings of Bible study, food and friendship.",
    line: "Bible study, food and friendship on Wednesday evenings.",
    aboutLine: "For students and young workers.",
    lead: "A weekly evening to open the Bible together, share a meal and get to know one another.",
    about: [
      "Young Adults meets every Wednesday at the church office. We eat together, read a book of the Bible chapter by chapter, and pray for one another. This term we are reading Ecclesiastes.",
      "Everyone in their twenties and early thirties is welcome, whether you are new to Finland, new to faith, or have been at UCC for years.",
    ],
    facts: [
      { label: "When", value: "Wednesdays", note: "18:00" },
      { label: "Where", value: "The church office", note: "Espoo" },
      { label: "Who", value: "Students and young workers", note: "From both congregations" },
      { label: "Now", value: "Reading Ecclesiastes" },
    ],
    action: { label: "Get in touch", href: CONTACT },
    placeholder: true,
  },
  {
    slug: "women",
    name: "Women",
    church: "both",
    image: "breakfast",
    when: "Saturday mornings",
    short: "Ladies' breakfasts at the church office, with time to share and pray.",
    line: "Breakfast, fellowship and the Bible on Saturday mornings.",
    aboutLine: "Ladies' breakfasts and more.",
    lead: "Women from both congregations gather around a table to eat, share and encourage one another in the Lord.",
    about: [
      "The ladies' breakfasts are potluck mornings at the church office in Espoo, from 09:00 to 11:00. Bring something to share if you can, and come as you are.",
      "Dates are posted on the Announcements page and in the bulletin.",
    ],
    facts: [
      { label: "When", value: "Saturday mornings", note: "09:00–11:00" },
      { label: "Where", value: "The church office", note: "Espoo" },
      { label: "Bring", value: "Something to share", note: "A potluck breakfast" },
    ],
    action: { label: "Get in touch", href: CONTACT },
    placeholder: true,
  },
  {
    slug: "men",
    name: "Men",
    church: "both",
    image: "bibleHand",
    when: "Saturday mornings",
    short: "Men's breakfasts at the church office, often with a guest speaker.",
    line: "Breakfast and the Bible together on Saturday mornings.",
    aboutLine: "Men's breakfasts and more.",
    lead: "Men from both congregations meet over breakfast to hear God's word and sharpen one another.",
    about: [
      "The men's breakfasts are potluck mornings at the church office in Espoo, from 09:00 to 11:00, often with a guest speaker.",
      "Dates are posted on the Announcements page and in the bulletin.",
    ],
    facts: [
      { label: "When", value: "Saturday mornings", note: "09:00–11:00" },
      { label: "Where", value: "The church office", note: "Espoo" },
      { label: "Bring", value: "Something to share", note: "A potluck breakfast" },
    ],
    action: { label: "Get in touch", href: CONTACT },
    placeholder: true,
  },
  {
    slug: "music",
    name: "Music",
    church: "both",
    image: "worshipHands",
    when: "Sundays",
    short: "Musicians and singers who help the church sing God's praise.",
    line: "Helping the church sing, old songs and new.",
    aboutLine: "Serving the church in song.",
    lead: "Our worship mixes old hymns and new songs, led by musicians and singers from the congregation.",
    about: [
      "The music teams serve in both congregations, practising during the week and leading the singing on Sunday.",
      "If you sing or play an instrument and would like to serve, we would love to hear from you.",
    ],
    facts: [
      { label: "When", value: "Sundays", note: "With practice through the week" },
      { label: "Where", value: "Both congregations" },
      { label: "Who", value: "Singers and musicians" },
    ],
    action: { label: "Offer to serve", href: CONTACT },
    coordinator: "Miriam Brown",
    placeholder: true,
  },
  {
    slug: "life-groups",
    name: "Life Groups",
    church: "both",
    image: "study",
    when: "Through the week",
    short: "Small groups that meet in homes to study the Bible, pray and eat together.",
    line: "Small groups in homes across the city.",
    aboutLine: "Church through the week.",
    lead: "Life Groups are where the church gets to know one another, in homes and around tables.",
    about: [
      "Groups meet through the week in homes across Espoo and Helsinki. Each week they talk through the study questions from Sunday's sermon, found in the bulletin, and pray together.",
      "Everyone is welcome to join a group. Sign up and we will find one near you.",
    ],
    facts: [
      { label: "When", value: "Through the week", note: "Each group sets its own evening" },
      { label: "Where", value: "In homes", note: "Across Espoo and Helsinki" },
      { label: "Study", value: "Sunday's sermon", note: "Questions in the bulletin" },
    ],
    action: { label: "Join a Life Group", href: CONTACT },
    placeholder: true,
  },
  {
    slug: "mother-child",
    name: "Mother & Child Club",
    church: "espoo",
    image: "motherChild",
    when: "Wednesdays, 10:00",
    short: "A weekly morning for parents and little ones to meet and play.",
    line: "A weekly morning for parents and little ones.",
    aboutLine: "Wednesday mornings in Espoo.",
    lead: "A relaxed morning for parents and little ones to play, talk and make friends.",
    about: [
      "The Mother & Child Club meets every Wednesday at 10:00 at UCC Espoo. Children play while parents have coffee and conversation.",
      "Mothers, fathers and grandparents are all welcome, from the church and the neighbourhood.",
    ],
    facts: [
      { label: "When", value: "Wednesdays", note: "10:00" },
      { label: "Where", value: "UCC Espoo", note: "Matinkylä" },
      { label: "Who", value: "Parents and little ones" },
    ],
    action: { label: "Get in touch", href: CONTACT },
    placeholder: true,
  },
  {
    slug: "outreach",
    name: "Outreach & Missions",
    church: "both",
    image: "worshipCourtyard",
    focus: "center 55%",
    when: "All year",
    short: "Sharing the gospel with our neighbours in Finland and beyond.",
    line: "Making Christ known, near and far.",
    aboutLine: "In Finland and beyond.",
    lead: "We long to see the gospel shared with our neighbours and new churches planted in Finland and beyond.",
    about: [
      "Through the year the church reaches out in the neighbourhood, welcomes newcomers to Finland, and supports mission partners abroad.",
      "Ask us how you can pray, give or take part.",
    ],
    facts: [
      { label: "When", value: "All year" },
      { label: "Where", value: "Espoo, Helsinki and beyond" },
      { label: "How", value: "Pray, give and take part" },
    ],
    action: { label: "Get in touch", href: CONTACT },
    coordinator: "Valtteri Kärkkäinen",
    placeholder: true,
  },
  {
    slug: "seniors",
    name: "Seniors",
    church: "both",
    image: "bibles",
    when: "Through the year",
    short: "Fellowship and care for the older members of the church.",
    line: "Fellowship and care for our older members.",
    aboutLine: "Wisdom shared across generations.",
    lead: "Our older members are a treasure to the church, and we want to care for one another at every age.",
    about: [
      "Through the year there are times of fellowship, visits and prayer for the seniors of both congregations.",
      "Ask us about what is planned.",
    ],
    facts: [
      { label: "When", value: "Through the year" },
      { label: "Where", value: "Both congregations" },
      { label: "Who", value: "Older members and friends" },
    ],
    action: { label: "Get in touch", href: CONTACT },
    placeholder: true,
  },
  {
    slug: "prayer",
    name: "Prayer",
    church: "both",
    image: "candles",
    when: "Every day",
    short: "Praying together for the church, our cities and the world.",
    line: "Bringing everything to God in prayer.",
    aboutLine: "We would love to pray for you.",
    lead: "We believe God hears and answers prayer, and we would be glad to pray for you.",
    about: [
      "The church prays together on Sundays, in Life Groups and through the week. Prayer points are in the bulletin each Sunday.",
      "If you have something you would like us to pray about, send a prayer request. It is read only by the pastors and the prayer team.",
    ],
    facts: [
      { label: "When", value: "Every day", note: "And together on Sundays" },
      { label: "Where", value: "Sundays, Life Groups and at home" },
      { label: "Ask", value: "Send a prayer request", note: "Read by the pastors and prayer team" },
    ],
    action: { label: "Send a prayer request", href: PRAYER_FORM },
    placeholder: true,
  },
];

export const ministries = z.array(ministrySchema).parse(data);
export const ministryBySlug = (slug: string): Ministry => {
  const m = ministries.find((x) => x.slug === slug);
  if (!m) throw new Error(`No ministry "${slug}" in src/content/ministries.ts`);
  return m;
};
