import { z } from "zod";
import { announcementSchema, type Announcement } from "./schema";

/**
 * Notices for /announcements/ and the bulletin. From ucclife.fi, December 2026.
 * A notice with `until` drops off by itself after that day.
 */
export const announcementsIntro = {
  /** Italic line beside "This month". */
  series: "Sermon series: the Gospel of Luke.",
};

const data: Announcement[] = [
  {
    title: "Ladies’ Christmas Breakfast",
    text: "A potluck breakfast at the church office in Espoo, 09:00–11:00. Bring something to share.",
    when: "Saturday 12 December",
    date: "2026-12-12",
    until: "2026-12-12",
    church: "both",
    links: [{ label: "Women", href: "/ministries/women/" }],
  },
  {
    title: "Combined Christmas Service",
    text: "Both congregations worship together in Matinkylä this Sunday.",
    when: "Sunday 13 December",
    date: "2026-12-13",
    until: "2026-12-13",
    church: "both",
    links: [{ label: "The bulletin", href: "/bulletin/" }],
  },
  {
    title: "Men’s Breakfast, with a guest speaker",
    text: "A potluck breakfast at the church office, 09:00–11:00.",
    when: "Saturday 19 December",
    date: "2026-12-19",
    until: "2026-12-19",
    church: "both",
    links: [{ label: "Men", href: "/ministries/men/" }],
  },
  {
    title: "Carols by Candlelight",
    text: "Christmas carols and readings by candlelight in Helsinki, 16:00–17:30. Bring a friend.",
    // DEMO: moved from Sunday 20 December to the 25th so the featured notice keeps showing for the pitch.
    when: "Friday 25 December",
    date: "2026-12-25",
    until: "2026-12-25",
    church: "helsinki",
    links: [],
    feature: {
      image: "candles",
      start: "16:00",
      end: "17:30",
      place: "Annankatu 7 (3rd floor), Helsinki",
      line: "An evening of carols and Christmas readings.",
      // Example words for the pitch: the church to replace.
      about: [
        "As the days grow short and dark, we gather by candlelight to hear the Christmas story again, from the promise of a Saviour to the birth of Jesus in Bethlehem.",
        "The evening follows the old pattern of readings and carols: a passage from the Bible, then a carol for everyone to sing. The words are printed, so you can join in even if the songs are new to you.",
        "Bring a friend, a neighbour or a colleague. It is a gentle way to spend an hour of Christmas with the church.",
      ],
      notes: [
        "Everyone is welcome, and it is free",
        "Children are welcome; families sit together",
        "The words of every carol are printed for you",
        "Coffee, tea and gingerbread afterwards",
      ],
      email: "miriam@ucclife.fi",
      example: true,
    },
  },
  {
    title: "Carol Service in Kauniainen",
    text: "At Kauniainen Methodist Church, 18:00–19:15.",
    when: "Wednesday 23 December",
    date: "2026-12-23",
    until: "2026-12-23",
    church: "both",
    links: [],
  },
  {
    title: "Newcomers’ meeting",
    text: "New to UCC? Stay after the morning service to meet the pastors and hear more about the church.",
    when: "Last Sunday of the month",
    date: "2026-12-01",
    church: "espoo",
    links: [],
  },
  {
    title: "Friday Night Youth",
    text: "Teens (grades 7–12) every week, pre-teens (grades 3–6) every other week. Bible study 18:10–19:00.",
    when: "Every Friday",
    date: "2026-12-01",
    church: "both",
    links: [{ label: "Youth", href: "/ministries/youth/" }],
  },
  {
    title: "Young Adults",
    text: "18:00 at the church office. We are reading Ecclesiastes together.",
    when: "Every Wednesday",
    date: "2026-12-01",
    church: "both",
    links: [{ label: "Young Adults", href: "/ministries/young-adults/" }],
  },
  {
    title: "Join a Life Group, or serve",
    text: "Life Groups meet in homes and use the study questions in the bulletin. Volunteers are welcome in both congregations.",
    when: "Sign up any time",
    date: "2026-12-01",
    church: "both",
    links: [
      { label: "Life Groups", href: "/ministries/life-groups/" },
      { label: "Volunteer", href: "/contact/#write" },
    ],
  },
  {
    title: "Membership class",
    text: "No class is planned at the moment. Let us know you are interested and we will tell you when the next one starts.",
    when: "Coming later",
    date: "2026-11-01",
    church: "both",
    links: [{ label: "Membership", href: "/membership/" }],
  },
];

/** Sorted: dated events soonest first, then standing notices. */
export const announcements = z
  .array(announcementSchema)
  .parse(data)
  .sort((a, b) => Number(!a.until) - Number(!b.until) || (a.until ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));

/** The id of a notice on /announcements/, e.g. "carols-by-candlelight". */
export const noticeId = (a: Announcement) =>
  a.title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Announcements that have their own event page at /events/<noticeId>/. */
export const eventPages = () => announcements.filter((a) => a.feature);

/** The featured event to show on a day: the soonest one still running. */
export const featuredOn = (today: string) => announcements.find((a) => a.feature && a.until && a.until >= today);

/** Notices still showing on a day (YYYY-MM-DD). */
export const currentAnnouncements = (today: string) => announcements.filter((a) => !a.until || a.until >= today);
