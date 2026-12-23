import type { SiteContent } from "./schema";

/** The Announcements page's own words and its standing notices (ucclife.fi, December 2026). Events come from the calendar. */
export const announcements: SiteContent["announcements"] = {
  image: "whiteDoors",
  focus: "50% 60%",
  line: "What is happening across our two congregations.",
  series: "Sermon series: the Gospel of Luke.",
  notices: [
    {
      title: "Newcomers’ meeting",
      text: "New to UCC? Stay after the morning service to meet the pastors and hear more about the church.",
      when: "Last Sunday of the month",
      church: "espoo",
      links: [],
    },
    {
      title: "Friday Night Youth",
      text: "Teens (grades 7–12) every week, pre-teens (grades 3–6) every other week. Bible study 18:10–19:00.",
      when: "Every Friday",
      church: "both",
      links: [{ label: "Youth", href: "/ministries/youth/" }],
    },
    {
      title: "Young Adults",
      text: "18:00 at the church office. We are reading Ecclesiastes together.",
      when: "Every Wednesday",
      church: "both",
      links: [{ label: "Young Adults", href: "/ministries/young-adults/" }],
    },
    {
      title: "Join a Life Group, or serve",
      text: "Life Groups meet in homes and use the study questions in the bulletin. Volunteers are welcome in both congregations.",
      when: "Sign up any time",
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
      church: "both",
      links: [{ label: "Membership", href: "/membership/" }],
    },
  ],
};
