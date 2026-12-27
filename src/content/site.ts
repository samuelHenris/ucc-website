import { announcements } from "./announcements";
import { ministries } from "./ministries";
import { siteSchema, type SiteContent } from "./schema";

/**
 * All site text and data. Facts come from ucclife.fi (December 2026).
 * Phase 2 moves this into the database with the same shape.
 */
const data: SiteContent = {
  ministryPages: ministries,
  site: {
    name: "United Community Church",
    tagline: { value: "One family, two congregations", placeholder: true },
    subtitle: "English-Speaking Church Serving the Cities of Espoo and Helsinki",
    copyright: "© 2026 United Community Church Association ry",
    social: { instagram: "https://www.instagram.com/uccfinland/", facebook: "https://www.facebook.com/uccfinland/" },
    bulletinUrl: "/bulletin/",
    // The livestream is still reached through the ucclife.fi bulletin page.
    liveUrl: "https://ucclife.fi/bulletin/",
    nav: [
      { label: "About", href: "/about/" },
      { label: "Bulletin", href: "/bulletin/" },
      { label: "Giving", href: "/giving/" },
      { label: "Contact", href: "/contact/" },
    ],
    // The full-screen menu: a heading per area, its pages and sections underneath.
    // Ministries have no pages of their own yet, so they open the Ministries section.
    menu: [
      {
        label: "Home",
        href: "/",
        children: [
          { label: "Our mission", href: "/#mission" },
          { label: "Who we are", href: "/#who-we-are" },
          { label: "Our churches", href: "/#churches" },
          { label: "Ministries", href: "/#ministries" },
          { label: "Calendar", href: "/#events" },
        ],
      },
      {
        label: "About",
        href: "/about/",
        children: [
          { label: "Our mission", href: "/about/#mission" },
          { label: "What makes us distinct", href: "/about/#distinctives" },
          { label: "What we believe", href: "/about/#beliefs" },
          { label: "Statement of faith", href: "/beliefs/" },
          { label: "Our story", href: "/about/#story" },
          { label: "Leadership", href: "/about/#leadership" },
          { label: "Senior Pastor", href: "/senior-pastor/" },
          { label: "Membership", href: "/membership/" },
          { label: "Contact us", href: "/contact/" },
        ],
      },
      {
        label: "I’m New",
        href: "/about/#visitors",
        children: [
          { label: "Your first visit", href: "/about/#visitors" },
          { label: "Visiting UCC Espoo", href: "/espoo/#about" },
          { label: "Visiting UCC Helsinki", href: "/helsinki/#about" },
          { label: "Find us", href: "/contact/#find-us" },
          { label: "Write to us", href: "/contact/#write" },
          { label: "Membership", href: "/membership/" },
        ],
      },
      {
        label: "Announcements",
        href: "/announcements/",
        stack: true,
        children: [
          { label: "All announcements", href: "/announcements/" },
          { label: "Calendar", href: "/#events" },
          { label: "Events in Espoo", href: "/espoo/#events" },
          { label: "Events in Helsinki", href: "/helsinki/#events" },
        ],
      },
      {
        label: "Ministries",
        href: "/ministries/",
        children: [
          { label: "All ministries", href: "/ministries/" },
          { label: "Children", href: "/ministries/children/" },
          { label: "Youth", href: "/ministries/youth/" },
          { label: "Young Adults", href: "/ministries/young-adults/" },
          { label: "Women", href: "/ministries/women/" },
          { label: "Men", href: "/ministries/men/" },
          { label: "Life Groups", href: "/ministries/life-groups/" },
          { label: "Mother & Child Club", href: "/ministries/mother-child/" },
          { label: "Music", href: "/ministries/music/" },
          { label: "Outreach & Missions", href: "/ministries/outreach/" },
          { label: "Seniors", href: "/ministries/seniors/" },
          { label: "Prayer", href: "/ministries/prayer/" },
        ],
      },
      {
        label: "Resources",
        href: "/giving/",
        children: [
          { label: "Giving", href: "/giving/" },
          { label: "Ways to give", href: "/giving/#ways" },
          { label: "Bank details", href: "/giving/#bank" },
          { label: "Statement of faith", href: "/beliefs/" },
          { label: "Instagram", href: "https://www.instagram.com/uccfinland/" },
          { label: "Facebook", href: "https://www.facebook.com/uccfinland/" },
        ],
      },
      {
        label: "Bulletin",
        href: "/bulletin/",
        children: [
          { label: "This week’s bulletin", href: "/bulletin/" },
          { label: "Live sermon", href: "https://ucclife.fi/bulletin/" },
          { label: "UCC Espoo, 10:30", href: "/espoo/" },
          { label: "UCC Helsinki, 16:00", href: "/helsinki/" },
          { label: "This Sunday in Espoo", href: "/espoo/#this-sunday" },
          { label: "This Sunday in Helsinki", href: "/helsinki/#this-sunday" },
          { label: "Ministries in Espoo", href: "/espoo/#ministries" },
          { label: "Ministries in Helsinki", href: "/helsinki/#ministries" },
        ],
      },
    ],
    footer: [
      { label: "Home", href: "/" },
      { label: "Beliefs", href: "/beliefs/" },
      { label: "Visitors", href: "/about/#visitors" },
      { label: "Give", href: "/giving/" },
      { label: "Contact", href: "/contact/" },
    ],
  },
  // A still photo for now: a summer baptism at UCC Espoo (church's own photo).
  // To bring back the Töölönlahti drone video: homeHeroImage "toolonlahti" + homeHeroVideo "/videos/home.mp4".
  homeHeroImage: "baptismDay",
  // Slideshow on Home, every 6 seconds. "focus" keeps faces in view when the photo is cropped.
  homeHeroSlides: [
    { image: "baptismDay", focus: "center 30%" },
    { image: "worshipCourtyard", focus: "center 55%" },
    { image: "courtyard", focus: "center 50%" },
    { image: "uccBuilding", focus: "center 40%" },
  ],
  // Christmas season; swap for another photo in January (Pexels 14745924, free to use, no credit needed).
  eventsImage: "advent",
  // New wording for the church to check.
  whoWeAre: {
    label: "Who we are",
    lead: "United in Christ, rooted in community, and on mission in creation.",
    centre: "United",
    items: [
      { icon: "word", title: "Christ", tagline: "The gospel we proclaim.", heading: "United in Christ",
        text: "At the heart of all we do is the gospel of Jesus Christ, who died for our sins and rose again. We gather each Sunday to worship him and hear his Word." },
      { icon: "people", title: "Community", tagline: "The people we are becoming.", heading: "Formed in community",
        text: "Because we belong to Christ, we belong to one another. Together we grow as disciples, share our lives and carry one another’s burdens." },
      { icon: "globe", title: "Creation", tagline: "The world we are sent to serve.", heading: "Sent into all creation",
        text: "Christ is Lord over all creation. We seek to make him known in word and deed, serving our neighbours and planting churches in Finland and beyond." },
    ],
  },
  mission: {
    value: {
      statement:
        "UCC is a family of congregations which exists to glorify God by proclaiming the gospel of Christ, forming disciples in community, on mission to extend God’s kingdom into all of creation.",
      points: [
        {
          title: "Christ",
          short: "Connecting people to God through worship, evangelism and discipleship.",
          long: "Our mission is grounded in our church’s identity in the gospel of Christ. Being united to him by grace through faith, we seek to connect people to God through worship, evangelism, and discipleship, demonstrating entire lives converted and transformed by the gospel.",
        },
        {
          title: "Community",
          short: "Made for relationship with God and with each other, growing together as disciples.",
          long: "Our identity in Christ binds us to a new community which is the context for our formation as disciples. We were made for relationship, with God and with each other. Growth in our vertical relationship with Christ leads us to be horizontally bound together in loving community, demonstrating together the life-changing power of the gospel.",
        },
        {
          title: "Creation",
          short: "Joining God on his mission to make himself known in all creation.",
          long: "United in Christ and community, we seek to join God on his mission to make himself known and enjoyed in all creation. By extending his grace and mercy in word and deed to our neighbors, we hope to see the growth of God’s kingdom and gospel-centered churches in Finland and beyond.",
        },
      ],
    },
    // Wording from the ucclife.fi staging About page; awaiting the pastor's confirmation.
    placeholder: true,
  },
  gallery: {
    eyebrow: "Life at UCC",
    title: "One Family, Many Moments",
    intro: "Sundays, small groups, breakfasts and baptisms in Espoo and Helsinki.",
    photos: [
      { image: "baptism", title: "Baptism", note: "Celebrating new life" },
      { image: "espooService", title: "Sunday in Espoo", note: "10:30, Matinkylä" },
      { image: "lifegroup", title: "Young Adults", note: "Wednesday evenings" },
      { image: "breakfast", title: "Breakfasts", note: "Saturday mornings" },
      { image: "helsinkiService", title: "Sunday in Helsinki", note: "16:00, Annankatu" },
      { image: "study", title: "Life Groups", note: "Bible study in homes" },
      { image: "candles", title: "Carols by Candlelight", note: "Christmas" },
      { image: "motherChild", title: "Mother & Child Club", note: "Wednesday mornings" },
    ],
  },
  ministries: {
    image: "gleaners",
    // NIV wording; for the church to confirm.
    verse: { text: "Now you are the body of Christ, and each one of you is a part of it.", ref: "1 Corinthians 12:27" },
    // Youth, Seniors and Prayer have no photo yet: their circle turns navy on hover. Each opens its page under /ministries/.
    items: [
      { label: "Children", icon: "children", href: "/ministries/children/", image: "motherChild", when: "Sundays" },
      { label: "Youth", icon: "youth", href: "/ministries/youth/", when: "Fridays" },
      { label: "Young Adults", icon: "youngAdults", href: "/ministries/young-adults/", image: "lifegroup", when: "Wednesdays" },
      { label: "Women", icon: "women", href: "/ministries/women/", image: "breakfast", when: "Saturdays" },
      { label: "Men", icon: "men", href: "/ministries/men/", image: "breakfast", when: "Saturdays" },
      { label: "Music", icon: "music", href: "/ministries/music/", image: "worshipCourtyard", when: "Sundays" },
      { label: "Life Groups", icon: "groups", href: "/ministries/life-groups/", image: "study", when: "In homes" },
      { label: "Outreach & Missions", icon: "missions", href: "/ministries/outreach/", image: "courtyard", when: "All year" },
      { label: "Seniors", icon: "seniors", href: "/ministries/seniors/" },
      { label: "Prayer", icon: "prayer", href: "/ministries/prayer/" },
    ],
  },
  churchesSection: {
    eyebrow: "One church, two stops on the metro",
    title: "Our Churches",
    metroNote: "About 20 minutes apart on the west metro",
    stopsBetween: ["Niittykumpu", "Urheilupuisto", "Tapiola", "Aalto-yliopisto", "Keilaniemi", "Koivusaari", "Lauttasaari", "Ruoholahti"],
  },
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
      heroImage: "matinkylaMetro",
      cardImage: "espooService",
      map: {
        area: "Matinkylä",
        stop: "Matinkylä",
        firstVisit: [
          { icon: "metro", text: "10 minutes on foot from Matinkylä metro" },
          { icon: "kids", text: "Sunday school for children from age 3" },
          { icon: "shoes", text: "Second floor; please leave your shoes at the door" },
        ],
      },
      welcomeImage: "baptism",
      service: {
        day: "Sunday",
        time: "10:30",
        venue: "Espoo Christian School",
        address: "Matinkartanontie 13 C, 02230 Espoo",
        geo: { lat: 60.16134, lon: 24.75122 },
        directions: [
          "About a 10-minute walk from Matinkylä metro station.",
          "Enter through the main doors from the courtyard; we meet on the second floor.",
          "Please leave your shoes at the door.",
          "Parking on the property is limited; more spaces are a short walk away.",
        ],
      },
      // Their pages, words and photos live in src/content/ministries.ts.
      ministries: ["children", "youth", "mother-child", "life-groups"],
      // Church page words. The lead and some step notes are new wording for the church to check.
      page: {
        aboutLine: "Near the metro in Matinkylä.",
        lead: "A family-friendly congregation, with worship old and new and preaching that works carefully through the Bible.",
        getHere: { title: "Matinkylä metro", note: "About a 10-minute walk" },
        visitImage: "courtyard",
        liveImage: "ezraLaw",
        liveFocus: "center 30%",
        visit: [
          { title: "10 minutes on foot from Matinkylä metro", note: "Enter through the main doors from the courtyard." },
          { title: "Second floor; please leave your shoes at the door", note: "Someone will be there to welcome you." },
          { title: "Sunday school for children from age 3", note: "Children go to their classes during the sermon." },
          { title: "Parking is limited", note: "More spaces are a short walk away." },
        ],
        heroCredit: { title: "Matinkylä metro station", author: "Markus Säynevirta", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/", source: "https://commons.wikimedia.org/wiki/File:Matinkyl%C3%A4_metro_station_(Nov_2017).jpg" },
      },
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
      heroImage: "toolonlahtiStill",
      cardImage: "helsinkiService",
      map: {
        area: "Downtown",
        stop: "Kamppi, downtown",
        firstVisit: [
          { icon: "metro", text: "15 minutes on foot from Central Station" },
          { icon: "kids", text: "A nursery and a Sunday school class" },
          { icon: "coffee", text: "Coffee together on the second floor afterwards" },
        ],
      },
      welcomeImage: "candles",
      service: {
        day: "Sunday",
        time: "16:00",
        address: "Annankatu 7 (3rd floor), 00120 Helsinki",
        geo: { lat: 60.16393, lon: 24.94179 },
        directions: [
          "About 15 minutes' walk from Helsinki central railway station; buses and trams stop within 5 minutes.",
          "The service is on the third floor, and coffee is served on the second floor afterwards.",
          "Parking is free on Sundays in most of downtown Helsinki (check the signs).",
        ],
      },
      ministries: ["children", "young-adults", "life-groups", "women", "men"],
      // Church page words. The lead and some step notes are new wording for the church to check.
      page: {
        aboutLine: "In the heart of downtown Helsinki.",
        lead: "A small, multigenerational congregation, with worship old and new and preaching that works carefully through the Bible.",
        getHere: { title: "Central Station", note: "About a 15-minute walk; buses and trams within 5 minutes" },
        visitImage: "candles",
        liveImage: "jonahNineveh",
        liveFocus: "center 55%",
        visit: [
          { title: "15 minutes on foot from Central Station", note: "Buses and trams stop within 5 minutes." },
          { title: "The service is on the third floor", note: "Someone will be there to welcome you." },
          { title: "A nursery and a Sunday school class", note: "For little ones and children during the service." },
          { title: "Coffee together on the second floor afterwards", note: "Parking is free on Sundays in most of downtown (check the signs)." },
        ],
        heroCredit: { title: "Töölönlahti", author: "kallerna", license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/", source: "https://commons.wikimedia.org/wiki/File:T%C3%B6%C3%B6l%C3%B6nlahti_1.jpg" },
      },
    },
  ],
  events: [
    { name: "Young Adults Christmas Party", date: "2026-12-09", start: "18:00", end: "21:00", place: "UCC Offices", church: "both", image: "lifegroup", ministry: "young-adults" },
    { name: "Youth Christmas Party", date: "2026-12-11", start: "17:30", end: "21:00", place: "UCC Matinkylä", church: "espoo", image: "youth", ministry: "youth" },
    { name: "Ladies' Christmas Breakfast", date: "2026-12-12", start: "09:00", end: "11:00", place: "UCC Offices", church: "both", image: "breakfast", ministry: "women", text: "A potluck breakfast at the church office in Espoo. Bring something to share." },
    { name: "Combined Christmas Service", date: "2026-12-13", place: "UCC Matinkylä", church: "both", image: "espooService", featured: true, text: "Both congregations worship together in Matinkylä this Sunday." },
    { name: "Men's Breakfast", date: "2026-12-19", start: "09:00", end: "11:00", place: "UCC Offices", church: "both", image: "breakfast", ministry: "men", text: "A potluck breakfast at the church office, with a guest speaker." },
    { name: "Carol Service in Kauniainen", date: "2026-12-23", start: "18:00", end: "19:15", place: "Kauniainen Methodist Church", church: "both", image: "candles" },
    { name: "Carols by Candlelight", date: "2026-12-25", start: "16:00", end: "17:30", place: "Annankatu 7 (3rd floor), Helsinki", church: "helsinki", image: "candles", featured: true, 
      text: "Christmas carols and readings by candlelight. Bring a friend.",
      // Example words for the pitch: the church to replace.
      about: [
        "As the days grow short and dark, we gather by candlelight to hear the Christmas story again, from the promise of a Saviour to the birth of Jesus in Bethlehem.",
        "The evening follows the old pattern of readings and carols: a passage from the Bible, then a carol for everyone to sing. The words are printed, so you can join in even if the songs are new to you.",
        "Bring a friend, a neighbour or a colleague. It is a gentle way to spend an hour of Christmas with the church.",
      ],
      notes: ["Everyone is welcome, and it is free", "Children are welcome; families sit together", "The words of every carol are printed for you", "Coffee, tea and gingerbread afterwards"],
      email: "miriam@ucclife.fi", popup: true, example: true,
    },
  ],
  announcements,
  recurring: [
    { name: "Young Adults", when: "Wednesdays, 18:00", place: "UCC Offices" },
    { name: "Friday Night Youth", when: "Fridays, 18:20", place: "UCC Offices" },
    { name: "Mother & Child Club", when: "Wednesdays, 10:00", place: "UCC Espoo" },
  ],
  about: {
    // PLACEHOLDER wording by Claude, for the church to approve.
    headline: ["A church for every nation, ", "grounded in the gospel", ", at home in Finland."],
    history: {
      intro: "From a small team in Leppävaara to a family of congregations across the capital region.",
      timeline: [
        { year: "2007", title: "Launched in Leppävaara", text: "Shaun and Katja moved from Tampere in 2006 to build a team in Leppävaara, and UCC launched here in 2007, with a vision for an ethnically diverse church grounded in the gospel." },
        { year: "2008", title: "United Community Church", text: "Espoo International Christian Fellowship merged with us, and we became United Community Church. A Bible study also began in Otaniemi." },
        { year: "2009", title: "Helsinki", text: "We opened a congregation in downtown Helsinki." },
        { year: "2013 to 2018", title: "Otaniemi", text: "The Otaniemi Bible study grew into a congregation serving the area." },
        { year: "2019", title: "Matinkylä", text: "Otaniemi and Leppävaara merged, preparing for a new building in Matinkylä and more church planting in the capital region." },
      ],
    },
    distinctives: [
      {
        title: "Bible-based and Word-Centered",
        short: "The Bible is God’s word and our ultimate authority, and we are committed to preaching, reading, studying and applying it.",
        long: "As Christians, we believe the Bible is God’s word, the ultimate authority in every area of life. While we avoid simplistic interpretations, we do not believe we can abandon the Bible just because there are parts which conflict with contemporary culture. We believe that the ancient truths of the Bible speak to every aspect of the modern world, so we are unashamedly committed to preaching, reading, studying, and applying the Bible.",
        icon: "book",
        image: "bibleHand",
      },
      {
        title: "Evangelical",
        short: "We affirm the historic Christian creeds and the centrality of the gospel: the good news of Jesus’ life, death and resurrection.",
        long: "Together with Christians throughout the ages, we affirm the historic Christian creeds such as the Apostles’ Creed. As an evangelical church, we are committed to centrality of the gospel: the good news about Jesus’ life, death and resurrection.",
        icon: "cross",
        image: "worshipHands",
      },
      {
        title: "Reformational",
        short: "The truths rediscovered in the Reformation shape our Sunday services and ministry.",
        long: "During the Protestant Reformation of the 16th and 17th centuries, many aspects of the Bible’s teaching were rediscovered and articulated more clearly than before, renewing the church and giving us an orientation and rich heritage which shapes our Sunday services and ministry.",
        icon: "scroll",
        image: "lutherStatue",
      },
      {
        // The staging page's longer text here described the congregations' partnership, not multi-ethnicity; awaiting the church's wording.
        title: "Multi-ethnic",
        short: "People from many nations and backgrounds worship together as one church, with English as our shared language.",
        icon: "globe",
        image: "worshipCourtyard",
      },
    ],
    beliefs: {
      intro:
        "From the earliest days of the church, Christians have written human summaries of their beliefs (doctrine) in brief statements. The following is a human attempt to summarize the central truths revealed in the Bible which we believe shows unity in Christ and helps to guard the church from error.",
      articles: [
        { title: "God", paragraphs: ["We believe that there is only one living and true God, who exists in three distinct persons: God the Father, the Son and the Holy Spirit. These three, the Trinity, are equal in essence and distinct in function."], refs: "Deuteronomy 6:4; Matthew 28:19" },
        { title: "The Father", paragraphs: ["The first person of the Trinity orders and directs all things according to his purpose and pleasure. He has created humanity to bring him glory and honour through His grace. While He is transcendent, He is also actively involved in His creation, offering an eternal relationship with us through His Son Jesus Christ."], refs: "Matthew 6:9; John 5:19-24; Ephesians 1:3-6; 2:1-10" },
        { title: "The Son", paragraphs: ["Jesus Christ is both the eternal Son of God and the virgin-born Son of man. Fully God, fully man, He surrendered nothing of His deity during His earthly life. His sinless, sacrificial offering on the cross satisfied the Father’s justice, offering atonement for all humanity’s sins for all time. We believe in His bodily resurrection, His physical ascension, and His return to earth to establish His earthly kingdom."], refs: "John 1:14-18; I Corinthians 15; Hebrews 1:3; Colossians 2:9; Revelation 20:11-15" },
        { title: "The Holy Spirit", paragraphs: ["The third person of the Trinity executes the will of God in this world through humanity by leading, guiding, filling, teaching and convicting. The Holy Spirit is not an impersonal force but a person, displaying all the qualities of personhood (intellect, emotions and will). Upon conversion, He equips believers by giving them gifts to be used for the good of the church that will bear fruit throughout their yielded lives."], refs: "John 16:5-16; I Corinthians 12; Ephesians 2:10; John 3:1-8; Ephesians 1:1; Galatians 5:16-25" },
        { title: "Humanity", paragraphs: ["We were created in the image of God and are destined to enjoy an intimate relationship with God, fulfilling His will here on earth. Sin entered into the world because of Adam and Eve’s willful sin, and has infected all of humanity. Our inherent sinful nature, received from our father Adam, separates us from God, leaving us spiritually dead and destined for physical death and an eternity removed from God."], refs: "Genesis 1-3; Romans 1:18-32; Romans 3; Romans 5; Ephesians 2:1-3" },
        {
          title: "Salvation",
          paragraphs: [
            "We believe that Jesus Christ died for our sins and that His death, burial and resurrection were the only sacrifice sufficient to offer mankind atonement for its sins. While salvation is available to all, it is only experienced by those who respond to His gracious gift with faith apart from works.",
            "We who respond are regenerated and baptised by the Holy Spirit, becoming children of God, given a new nature and placed within the universal body of Christ, making us eternally secure in Him. As a result of our new relationship with God through His Son Jesus, we are now called to a life of submission to the Holy Spirit, manifesting spiritual fruit, and doing God’s preordained good works.",
          ],
          refs: "John 14:6; Titus 3:4-7; Acts 4:12; John 1:12; Romans 3:21-26; Ephesians 1:7, 2:8-9; Hebrews 10:10-12; I John 5:11-13; Galatians 3:26; John 3:16",
        },
        { title: "The Scriptures", paragraphs: ["We believe that every word in the original writings is inspired by God and is without error. The Word of God reveals God’s nature and will to all mankind, and because of this it is the foundation of faith and practice. We affirm that, while Scripture is accurate in all matters, it was never given to be an end in and of itself, but rather as a means to a relationship with God. The teaching of Scripture has a preeminent position in our church because of this authority."], refs: "II Timothy 3:16-17; II Peter 1:20-21; Hebrews 4:12; John 17:17" },
        {
          title: "The Church",
          paragraphs: [
            "All who place their faith in God through His Son Jesus Christ are part of the universal body of believers known as the church. This placement requires the association of the believer with other followers of Christ in a local assembly.",
            "The purpose of the local church is to lead people to Christ and to bring them to maturity in Christ. The members of the local church should live in humble submission to other Spirit-led believers and to the God appointed leaders of the church.",
            "UCC is an autonomous local assembly led by Jesus Christ, who gives direction through a body of appointed elders.",
          ],
          refs: "Hebrews 10:24-25; Acts 2:41-47; I Corinthians 12-14; Matthew 28:18-20; Ephesians 2:19-22; I Thessalonians 4:15-17",
        },
        {
          title: "The Future",
          paragraphs: [
            "We believe that the next great event in human history will be the return of Jesus Christ for His children. This is the blessed hope of all followers of Jesus Christ. While the return is a prophetic truth of Scripture, we acknowledge that the believer should not passively await this event, but should labour with all his might in the power of the Spirit to fulfill His will in our lives through righteous living, evangelism and discipleship.",
            "After the return of Christ, those who have accepted God’s gracious gift of salvation will worship God forever in heaven. Those who do not will spend an eternity separated from Him in hell.",
          ],
          refs: "Matthew 24:36; I Thessalonians 4:15-17; John 14:1-3; Matthew 24-25",
        },
      ],
      // Short lines condensed by Claude from the articles above, for the church to check.
      summary: [
        { title: "God", text: "One living and true God: Father, Son and Holy Spirit." },
        { title: "Jesus", text: "Fully God and fully man. He died for our sins, rose bodily and will return." },
        { title: "The Holy Spirit", text: "A person, who leads, teaches and gives gifts to believers." },
        { title: "The Bible", text: "God’s inspired word, the foundation of our faith and life." },
        { title: "Salvation", text: "A free gift of grace, received by faith in Christ, apart from works." },
        { title: "The church", text: "All believers are one body, gathered in local churches to grow in Christ." },
      ],
    },
    family: {
      intro: "Each congregation has its own elders and its own character. Together we share one vision, one elder board and one statement of faith.",
      unitedBy: ["Shared vision", "Shared resources", "Relationships", "One elder board", "One statement of faith"],
    },
    // Bios word for word from ucclife.fi/staff (December 2026); Sunkyung and Oliver have none yet ("Coming soon" there).
    leadership: [
      { name: "Shaun Rossi", role: "Senior Pastor", congregation: "Espoo and Helsinki", image: "shaun", onAbout: true, bio: "A native of Connecticut, USA, Shaun moved to Finland in 2000, where he studied at university and was involved in church planting. He has served as Senior Pastor of UCC for nearly twenty years. Shaun and his wife, Katja, have been married for 22 years and have five children. His passion is to see people grow in Christ, healthy churches established and the next generation of Christian leaders equipped for ministry." },
      { name: "Daniel Ottoson", role: "Executive Pastor", congregation: "Espoo", image: "daniel", onAbout: true, email: "daniel@ucclife.fi", bio: "Daniel is the administrative coordinator of UCC Espoo and looks after the executive functions at UCC. Originally from the USA, Daniel moved to Finland with his wife Anne in 2007 after spending two years on the missions field in south Asia. The Ottosons have four children. Daniel has a BA in Theology from Agricola Theological Seminary and has a heart for soulcare and discipleship. He is currently working on a certification in Biblical counseling." },
      { name: "Miriam Brown", role: "Worship Leader and Helsinki Admin Coordinator", congregation: "Helsinki", image: "miriam", email: "miriam@ucclife.fi", bio: "Miriam works for UCC as an administrative coordinator of UCC Helsinki as well as the music coordinator and communications officer for all of UCC. Miriam has a Masters degree in Theological Studies from Agricola Theological Seminary, and is working on a second album. Her first album, titled “Where Else Can I Go” is available online on all the usual platforms." },
      { name: "Sunkyung Sommarberg", role: "Adult Ministries Coordinator" },
      { name: "Oliver Salonen", role: "Interim Youth Coordinator" },
      { name: "Valtteri Kärkkäinen", role: "Missions Coordinator", bio: "Valtteri is currently studying at seminary full-time and doing a ministry apprenticeship at UCC with the aim of becoming a long-term cross-cultural missionary." },
      { name: "Sean de Villiers", role: "Office Administrator", image: "sean", bio: "Sean is currently studying Business administration and working with the staff team as our office administrator. He is married to Sofia and they have two kids. Originally from South Africa, Sean came to Finland in 2004. Sean worked with OM on the Doulos Ship for two years. After moving to Finland, Sean studied to be a chef, and worked as a chef for 15 years. Sean has a B.A. in Theology and is still finishing his Masters in Theology." },
    ],
    visitors: [
      { title: "In English", text: "Services are in English, and people from many countries and backgrounds feel at home." },
      { title: "For children", text: "Espoo has Sunday school during the sermon for ages 3 to grade 6 and a nursery for under-3s. Helsinki has a nursery and a Sunday school class." },
      { title: "The service", text: "Singing, prayer, Bible reading and a sermon that explains a passage of Scripture. It lasts about an hour and a half." },
      { title: "Afterwards", text: "Stay for coffee and light refreshments. We would love to meet you." },
    ],
  },
  pastor: {
    id: "shaun-rossi",
    name: "Shaun Rossi",
    image: "shaun",
    kicker: "Senior Pastor",
    line: "Senior pastor of UCC, Espoo and Helsinki",
    // Bio supplied for the site, December 2026; school names left out on request.
    bio: [
      "A native of Connecticut, USA, Shaun moved to Finland in 2000, where he studied at university and was involved in church planting. He has served as Senior Pastor of UCC for nearly twenty years. Shaun and his wife, Katja, have been married for 22 years and have five children.",
      "Shaun earned degrees in theology in the United Kingdom and holds a PhD in Theology and a Doctor of Ministry (DMin). Alongside his pastoral responsibilities, he serves as a seminary dean and senior lecturer, and as an adjunct professor in the USA. He previously served as European Director of Church Planting for Operation Mobilisation.",
      "His passion is to see people grow in Christ, healthy churches established and the next generation of Christian leaders equipped for ministry.",
    ],
    facts: [
      { label: "In Finland", value: "Since 2000" },
      { label: "At UCC", value: "Nearly twenty years" },
      { label: "Degrees", value: "PhD in Theology, DMin" },
    ],
    write: { label: "Write to Shaun", href: "/contact/#write" },
    // EXAMPLE verse until the church chooses one (ESV wording).
    verse: { value: { text: "Shepherd the flock of God that is among you.", ref: "1 Peter 5:2" }, placeholder: true },
    tiers: [
      { label: "Senior Pastor", people: ["shaun-rossi"] },
      { label: "Executive Pastor", people: ["daniel-ottoson"] },
      { label: "Staff", people: ["miriam-brown", "sunkyung-sommarberg", "oliver-salonen", "valtteri-karkkainen"] },
      // Teams are EXAMPLES until the church sends the real list.
      { label: "Serving", people: ["sean-de-villiers"], teams: { value: ["Elders", "Deacons", "Life group leaders", "Sunday school teachers", "Music team", "Welcome team", "Tech and livestream"], placeholder: true } },
    ],
  },
  giving: {
    accountName: "United Community Church Association Ry",
    iban: "FI98 1112 3000 3403 87",
    permit: "RA/2024/1279",
    mobilePayNote: "MobilePay details are shown on the screen during each service.",
    cashNote: "You can give cash during the offering in any service.",
    verse: { text: "Each one must give as he has decided in his heart, not reluctantly or under compulsion, for God loves a cheerful giver.", ref: "2 Corinthians 9:7" },
  },
  contact: {
    emails: [
      { label: "Espoo and church office", address: "daniel@ucclife.fi" },
      { label: "Helsinki and communications", address: "miriam@ucclife.fi" },
    ],
  },
};

export const content: SiteContent = siteSchema.parse(data);
