import { siteSchema, type SiteContent } from "./schema";

/**
 * All site text and data. Facts come from ucclife.fi (December 2026).
 * Phase 2 moves this into the database with the same shape.
 */
const data: SiteContent = {
  site: {
    name: "United Community Church",
    tagline: { value: "One family, two congregations", placeholder: true },
    subtitle: "English-Speaking Church Serving the Cities of Espoo and Helsinki",
    copyright: "© 2026 United Community Church Association ry",
    social: { instagram: "https://www.instagram.com/uccfinland/", facebook: "https://www.facebook.com/uccfinland/" },
    bulletinUrl: "https://ucclife.fi/bulletin/",
    nav: [
      { label: "About", href: "/about/" },
      { label: "Giving", href: "/giving/" },
      { label: "Contact", href: "/contact/" },
    ],
    menu: [
      { label: "Home", href: "/" },
      { label: "UCC Espoo", href: "/espoo/" },
      { label: "UCC Helsinki", href: "/helsinki/" },
      {
        label: "About",
        href: "/about/",
        children: [
          { label: "Our Story", href: "/about/#story" },
          { label: "Beliefs", href: "/about/#beliefs" },
          { label: "Leadership", href: "/about/#leadership" },
          { label: "Visitors", href: "/about/#visitors" },
        ],
      },
      { label: "Giving", href: "/giving/" },
      { label: "Contact", href: "/contact/" },
    ],
    footer: [
      { label: "Home", href: "/" },
      { label: "Beliefs", href: "/about/#beliefs" },
      { label: "Visitors", href: "/about/#visitors" },
      { label: "Give", href: "/giving/" },
      { label: "Contact", href: "/contact/" },
    ],
  },
  homeHeroImage: "espooService",
  // Aerial view over a lakeside city: the region, not one congregation.
  homeHeroVideo: "/videos/home.mp4",
  mission: {
    value: { statement: "A family of congregations that exists to glorify God by proclaiming the gospel of Christ." },
    placeholder: true,
  },
  aboutIntro:
    "We are an English-speaking family of congregations serving Finland's capital region. People from many countries and every generation worship together, hear the Bible taught, and share life during the week.",
  pillars: [
    { title: "Rooted in the Word", text: "Bible-based, Word-centred preaching that works through the Scriptures week by week.", icon: "word" },
    { title: "Many nations, one family", text: "An international, multicultural church where English is our shared language.", icon: "world" },
    { title: "Two congregations", text: "Espoo and Helsinki, each with its own elders, united by one statement of faith.", icon: "community" },
  ],
  churches: [
    {
      slug: "espoo",
      name: "UCC Espoo",
      tagline: "A family-friendly congregation in Matinkylä",
      subtitle: "English-Speaking Church in Espoo, Finland",
      about: [
        "Located near the transport hub in Matinkylä, UCC Espoo is a family-friendly congregation. Our services mix contemporary and traditional worship, with preaching that works carefully through the Bible.",
        "We meet on Sunday mornings at Espoo Christian School, with Sunday school for children and coffee together after the service.",
      ],
      cardText: "Sundays at 10:30 in Matinkylä, a short walk from the metro. Sunday school for children from age 3.",
      heroImage: "espooService",
      heroVideo: "/videos/espoo.mp4",
      cardImage: "espooService",
      welcomeImage: "baptism",
      service: {
        day: "Sunday",
        time: "10:30",
        venue: "Espoo Christian School",
        address: "Matinkartanontie 13 C, 02230 Espoo",
        directions: [
          "About a 10-minute walk from Matinkylä metro station.",
          "Enter through the main doors from the courtyard; we meet on the second floor.",
          "Please leave your shoes at the door.",
          "Parking on the property is limited; more spaces are a short walk away.",
        ],
      },
      ministries: [
        { name: "Kids and Youth", text: "Sunday school during the sermon, and Friday nights for pre-teens and teens.", image: "youth" },
        { name: "Life Groups", text: "Small groups that meet in homes to study the Bible, pray and eat together.", image: "study" },
        { name: "Mother & Child Club", text: "A weekly morning for parents and little ones to meet and play.", image: "motherChild" },
      ],
    },
    {
      slug: "helsinki",
      name: "UCC Helsinki",
      tagline: "A small, multigenerational congregation downtown",
      subtitle: "English-Speaking Church in Helsinki, Finland",
      about: [
        "Located in the heart of downtown Helsinki, UCC Helsinki is a small, multigenerational congregation. Our services mix contemporary and traditional worship, with preaching that works carefully through the Bible.",
        "We meet on Sunday afternoons at Annankatu 7, with a nursery and a Sunday school class, and coffee together after the service.",
      ],
      cardText: "Sundays at 16:00 on Annankatu, 15 minutes' walk from the central railway station.",
      heroImage: "helsinkiService",
      heroVideo: "/videos/helsinki.mp4",
      cardImage: "helsinkiService",
      welcomeImage: "candles",
      service: {
        day: "Sunday",
        time: "16:00",
        address: "Annankatu 7 (3rd floor), 00120 Helsinki",
        directions: [
          "About 15 minutes' walk from Helsinki central railway station; buses and trams stop within 5 minutes.",
          "The service is on the third floor, and coffee is served on the second floor afterwards.",
          "Parking is free on Sundays in most of downtown Helsinki (check the signs).",
        ],
      },
      ministries: [
        { name: "Breakfasts", text: "Ladies' and men's breakfasts at the church office on Saturday mornings.", image: "breakfast" },
        { name: "Young Adults", text: "Wednesday evenings of Bible study, food and friendship.", image: "lifegroup" },
        { name: "Life Groups", text: "Small groups that meet in homes to study the Bible, pray and eat together.", image: "study" },
      ],
    },
  ],
  events: [
    { name: "Young Adults Christmas Party", date: "2026-12-09", start: "18:00", end: "21:00", place: "UCC Offices", church: "both", image: "lifegroup" },
    { name: "Youth Christmas Party", date: "2026-12-11", start: "17:30", end: "21:00", place: "UCC Matinkylä", church: "espoo", image: "youth" },
    { name: "Ladies' Christmas Breakfast", date: "2026-12-12", start: "09:00", end: "11:00", place: "UCC Offices", church: "both", image: "breakfast" },
    { name: "Combined Christmas Service", date: "2026-12-13", place: "UCC Matinkylä", church: "both", image: "espooService", featured: true },
    { name: "Men's Breakfast", date: "2026-12-19", start: "09:00", end: "11:00", place: "UCC Offices", church: "both", image: "breakfast" },
    { name: "Carols by Candlelight", date: "2026-12-20", start: "16:00", end: "17:30", place: "UCC Helsinki", church: "helsinki", image: "candles", featured: true },
    { name: "Carol Service in Kauniainen", date: "2026-12-23", start: "18:00", end: "19:15", place: "Kauniainen Methodist Church", church: "both", image: "candles" },
  ],
  recurring: [
    { name: "Young Adults", when: "Wednesdays, 18:00", place: "UCC Offices" },
    { name: "Friday Night Youth", when: "Fridays, 18:20", place: "UCC Offices" },
    { name: "Mother & Child Club", when: "Wednesdays, 10:00", place: "UCC Espoo" },
  ],
  about: {
    story: [
      "UCC began in 2007, when a church-planting team launched a new congregation in Leppävaara, Espoo. In 2008 an international church in Espoo merged with it, and the congregation took the name United Community Church.",
      "A congregation in downtown Helsinki followed in 2009. In 2019 the Espoo congregations came together in preparation for a new home in Matinkylä.",
      "Today UCC is a family of two congregations, Espoo and Helsinki. Each has its own elders, an elder board serves the whole church, and we are united by one statement of faith.",
    ],
    beliefs: {
      intro: "Our statement of faith is a human attempt to summarise the central truths revealed in the Bible. These are its headings.",
      distinctives: ["Bible-based and Word-centred", "Evangelical", "Reformational", "Multi-ethnic"],
      statementHeadings: ["God", "The Father", "The Son", "The Holy Spirit", "Humanity", "Salvation", "The Scriptures", "The Church", "The Future"],
    },
    leadership: [
      { name: "Shaun Rossi", role: "Senior Pastor", congregation: "Espoo and Helsinki", image: "shaun" },
      { name: "Daniel Ottoson", role: "Executive Pastor", congregation: "Espoo", image: "daniel", email: "daniel@ucclife.fi" },
      { name: "Miriam Brown", role: "Worship Leader and Helsinki Admin Coordinator", congregation: "Helsinki", image: "miriam", email: "miriam@ucclife.fi" },
      { name: "Sunkyung Sommarberg", role: "Adult Ministries Coordinator" },
      { name: "Oliver Salonen", role: "Interim Youth Coordinator" },
      { name: "Valtteri Kärkkäinen", role: "Missions Coordinator" },
      { name: "Sean de Villiers", role: "Office Administrator", image: "sean" },
    ],
    visitors: [
      { title: "In English", text: "Services are in English, and people from many countries and backgrounds feel at home." },
      { title: "For children", text: "Espoo has Sunday school during the sermon for ages 3 to grade 6 and a nursery for under-3s. Helsinki has a nursery and a Sunday school class." },
      { title: "The service", text: "Singing, prayer, Bible reading and a sermon that explains a passage of Scripture. It lasts about an hour and a half." },
      { title: "Afterwards", text: "Stay for coffee and light refreshments. We would love to meet you." },
    ],
  },
  giving: {
    accountName: "United Community Church Association Ry",
    iban: "FI98 1112 3000 3403 87",
    permit: "RA/2024/1279",
    mobilePayNote: "MobilePay details are shown on the screen during each service.",
    cashNote: "You can give cash during the offering in any service.",
  },
  contact: {
    emails: [
      { label: "Espoo and church office", address: "daniel@ucclife.fi" },
      { label: "Helsinki and communications", address: "miriam@ucclife.fi" },
    ],
  },
};

export const content: SiteContent = siteSchema.parse(data);
