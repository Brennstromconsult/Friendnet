/*
 * AUTO PROFILE templates. The "AUTO PROFILE" button on the edit page throws
 * away everything on a profile EXCEPT the display name and rolls one of these
 * at random (never the one currently applied — tracked via theme.autoId).
 *
 * Each template is plain input for the real zod schemas (fieldsSchema /
 * themeSchema in profileTheme.ts) — the apply route parses them, so anything
 * invalid here would be caught there. Image assets (avatar/banner/bg/song) are
 * deliberately omitted: variety comes from colours + a built-in patterns.css
 * pattern, so no files are generated at click time.
 */
import type { ProfileFields, ProfileTheme } from "./profileTheme";

export type AutoProfile = {
  id: string;
  statusText: string;
  theme: Partial<ProfileTheme> & Pick<ProfileTheme, "colors" | "font" | "pattern" | "statusThirdPerson">;
  fields: Partial<ProfileFields>;
};

// colours, in order: pageBg, headerBg, headerText, boxBg, boxHeaderBg,
// boxHeaderText, sidebarBg, border, link, text
const col = (
  pageBg: string, headerBg: string, headerText: string, boxBg: string, boxHeaderBg: string,
  boxHeaderText: string, sidebarBg: string, border: string, link: string, text: string
) => ({ pageBg, headerBg, headerText, boxBg, boxHeaderBg, boxHeaderText, sidebarBg, border, link, text });

// Every template shows its boxes in this order; boxes with no content just
// don't render (see boxHasContent).
const ORDER = ["about", "custom:c1", "favorites", "interests", "custom:c2", "eduwork", "basic", "contact"];

export const AUTO_PROFILES: AutoProfile[] = [
  {
    id: "ap-knight",
    statusText: "seeks the fabled ‘Wi-Fi’. The oracle at the coffee house speaks of it, but demands a ‘password’.",
    theme: {
      colors: col("#23201a", "#7a1420", "#f0d98a", "#f5efe0", "#e6dcc3", "#5a1018", "#efe7d4", "#b9a97f", "#7a1420", "#2a251c"),
      font: "georgia", fontSize: 13, pattern: "crosshatch", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "The Kingdom of A$%#dishmore (it does not appear on your ‘Google Maps’)",
      birthday: "The Third Age, a Tuesday",
      relationship: "its_complicated",
      political: "Loyal to the King. Any king. Which one is it currently? Nobody will tell me.",
      religious: "I have sworn several oaths and lost track of them",
      imHandle: "SirReginald_LanceALot",
      education: "Squire-schooled in swordsmanship, jousting, and courtly manners. Not, alas, in ‘taxes’.",
      work: "Full-time knight. Currently between quests. Will slay dragon for lodging.",
      activities: "Challenging vending machines to single combat · getting lost · maintaining armour",
      interests: "Chivalry, honour, and the noble hunt for a functioning outlet to charge my ‘phone’",
      music: "Lute. Only lute. The tiny speaking box also plays lute if you shout ‘Hey Assistant’.",
      movies: "I attended a ‘cinema’. I drew my sword when the horse appeared. I am no longer welcome there.",
      tv: "A glowing tapestry that never sleeps. Sorcery. I watch it for six hours nightly.",
      books: "The Code of Chivalry · a pamphlet on ‘Two-Factor Authentication’ I do not understand",
      quotes: "“A knight’s worth is measured not in gold, but in valour.” (I have neither. I have a coupon.)",
      aboutMe:
        "Hark! I am Sir Reginald, knight of the realm, hurled by foul enchantment into this baffling age of " +
        "‘apps’ and ‘subscriptions’.\n\nI have bested ogres, but the self-checkout machine defeats me daily. " +
        "It insists there is an ‘unexpected item in the bagging area’. There is not. It is my honour.",
    },
  },
  {
    id: "ap-ficus",
    statusText: "is photosynthesising and would prefer you did not touch her leaves without consent.",
    theme: {
      colors: col("#0f2417", "#1f7a44", "#eafff0", "#ffffff", "#e8f6ec", "#14532d", "#f2faf4", "#bfe3c8", "#1f7a44", "#14311f"),
      font: "verdana", fontSize: 12, pattern: "circles", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "A tasteful ceramic pot, second shelf, near the good light",
      birthday: "The morning I was repotted — my true self emerged",
      relationship: "single",
      political: "Pro-sunlight. Anti-overwatering. Firmly against being moved ‘just for the aesthetic’.",
      religious: "I worship the window. The window giveth.",
      imHandle: "ficus.the.lifestyle.plant",
      education: "Self-taught. I have never left this pot and I know everything worth knowing.",
      work: "Full-time houseplant. Part-time judging your interior decor choices. Unpaid, as usual.",
      activities: "Growing (slowly, don’t rush me) · dropping one leaf for attention · thriving",
      interests: "Indirect sunlight, well-draining soil, being described as ‘low maintenance’ (a lie)",
      music: "The gentle hum of the humidifier. Occasionally jazz, if the humans insist.",
      movies: "Little Shop of Horrors (aspirational). The Happening (a documentary, frankly).",
      tv: "I face the television but I am, in truth, watching you.",
      books: "The Secret Life of Plants · your unopened mail, which I lean on",
      quotes: "“Bloom where you are potted.” — me, to myself, daily, unmoving",
      aboutMe:
        "Hi loves 🌿 Ficus here. Yes, THE Ficus. Living my best sedentary life on the second shelf and " +
        "romanticising it.\n\nPeople call me ‘just a plant’. People also forget to water me for eleven days " +
        "and then act surprised. We are not the same. Remember to hydrate. (I am not able to.)",
    },
  },
  {
    id: "ap-grug",
    statusText: "invent fire. again. someone keep turn off. grug tired.",
    theme: {
      colors: col("#211c17", "#8a5a2b", "#ffe9c7", "#efe6d8", "#ddceb6", "#5c3a17", "#e7dccb", "#b39a76", "#8a4a1f", "#2c241b"),
      font: "courier", fontSize: 13, pattern: "triangles", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "cave. good cave. dry cave. best cave.",
      birthday: "many moon ago. grug lose count after ‘lots’.",
      relationship: "its_complicated",
      political: "big rock leader good. small rock leader also good. grug like rock.",
      religious: "sun god. moon god. thunder scary god. grug hedge bet, worship all.",
      imHandle: "grug_smash",
      education: "grug learn fire hot by touch fire. grug learn twice. grug slow learner.",
      work: "hunt mammoth. mammoth gone now. grug hunt sandwich. sandwich also good.",
      activities: "draw on wall · invent wheel (square, need work) · yell at cloud",
      interests: "rock. stick. fire. shiny thing. grug simple guy.",
      music: "grug bang two rock together. crowd go mild.",
      movies: "grug see own shadow on cave wall. six hour epic. grug cry at end.",
      tv: "fire is grug television. fire always good show. grug never miss episode.",
      books: "book no invent yet. grug ahead of time. or behind. grug confuse.",
      quotes: "“ugh.” — grug, on the human condition",
      aboutMe:
        "grug. grug is grug. you read this? impressive. grug not read. grug just vibe.\n\n" +
        "grug displace in time by strange lightning. now grug here. many button. many screen. grug press " +
        "all button. grug break internet one time. sorry. grug go back to draw buffalo now.",
    },
  },
  {
    id: "ap-villain",
    statusText: "has traded world domination for macramé. The plant hangers, however, WILL be flawless.",
    theme: {
      colors: col("#0d0716", "#2e0f5e", "#b9ff5e", "#17102a", "#241640", "#b9ff5e", "#17102a", "#3d2a63", "#b9ff5e", "#e6ddf5"),
      font: "georgia", fontSize: 12, pattern: "honeycomb", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "A hollowed-out volcano (now a charming Airbnb, 4.7 stars, ‘great lair energy’)",
      birthday: "The night the lightning struck the laboratory — you know the one",
      relationship: "single",
      political: "Formerly: total global control. Currently: HOA treasurer. The power is comparable.",
      religious: "I once tried to become a god. HR flagged it. Now I just do hot yoga.",
      imHandle: "dr.malfeasance.retired",
      education: "PhD, Applied Menace (revoked). Certificate, Beginner’s Pottery (framed, cherished).",
      work: "Retired supervillain. Consulting occasionally on other people’s doomsday devices. For fun.",
      activities: "Macramé · monologuing at my cat · slowly stroking said cat · scrapbooking my old crimes",
      interests: "Death rays (nostalgically), essential oils, and gently menacing my neighbours’ superior lawn",
      music: "Ominous organ. Whale sounds. A playlist titled ‘Sinister but Make It Cozy’.",
      movies: "Anything where the villain has a good skincare routine and a better exit line",
      tv: "Cooking competitions. I critique them the way I once critiqued my henchmen. Harshly.",
      books: "‘The Subtle Art of Not Giving a Doomsday’ · my own unpublished 900-page manifesto",
      quotes: "“So. We meet again.” — me, to the barista, who does not remember me",
      aboutMe:
        "They called me mad. They called me a menace. They were, to be fair, correct.\n\nBut one cannot " +
        "hold the world to ransom forever — the back gives out, the henchmen unionise. So I hung up the cape " +
        "and took up macramé. Do not mistake serenity for weakness. I still have the death ray. It is a lamp now. " +
        "It is a WONDERFUL lamp.",
    },
  },
  {
    id: "ap-goose",
    statusText: "THE POND IS NOT GOING TO INTIMIDATE ITSELF. GET UP. WE GO NOW. HONK.",
    theme: {
      colors: col("#fff8dc", "#ffcc00", "#1a1a1a", "#ffffff", "#fff3bf", "#7a5a00", "#fffbe6", "#f0d24a", "#c78a00", "#2a2410"),
      font: "comic", fontSize: 14, pattern: "confetti", layout: "two", statusThirdPerson: false, boxOrder: ORDER,
    },
    fields: {
      hometown: "THE POND. YOUR POND NOW. WE SEIZE IT AT DAWN.",
      birthday: "EVERY DAY IS THE DAY YOU DECIDE IT IS. HONK.",
      relationship: "its_complicated",
      political: "I DO NOT DO POLITICS. I DO RESULTS. THE RESULT IS HONKING.",
      religious: "I BELIEVE IN YOU. ALSO BREAD. MOSTLY BREAD.",
      imHandle: "HONK_YOUR_LIFE_COACH",
      education: "SCHOOL OF HARD HONKS. GRADUATED TOP OF THE FLOCK. THE FLOCK WAS ME.",
      work: "MOTIVATIONAL GOOSE. I MOTIVATE. YOU MOVE. THAT IS THE ARRANGEMENT.",
      activities: "CHASING JOGGERS (CARDIO) · HISSING AT DOUBT · TAKING WHAT IS OURS",
      interests: "WINNING. BREAD. THE THRILL OF THE CHASE. WINNING AGAIN. MORE BREAD.",
      music: "AIR HORN. MY OWN HONK. A REMIX OF MY OWN HONK. TURN IT UP.",
      movies: "‘TOP GUN’. BUT EVERY TIME HE FLIES, IMAGINE IT IS ME, HONKING, DESCENDING UPON A PICNIC.",
      tv: "I DO NOT WATCH TV. TV WATCHES ME. NERVOUSLY.",
      books: "‘WHO MOVED MY BREAD’ · ‘THE 7 HABITS OF HIGHLY AGGRESSIVE WATERFOWL’",
      quotes: "“HONK.” — a war cry, a promise, a lifestyle",
      aboutMe:
        "LISTEN. I am not here to be your friend. I am here to be your GOOSE.\n\nYou think you cannot? I have " +
        "seen you flee from me across an entire car park at a speed you SWORE you did not have. The potential " +
        "was ALWAYS there. I merely honked it out of you. Now GET IN THE POND. WE HAVE WORK TO DO. HONK.",
    },
  },
  {
    id: "ap-pirate",
    statusText: "commands the seven seas exclusively via a highly detailed model boat. The bathtub is, and remains, empty.",
    theme: {
      colors: col("#071a2b", "#0b3a5c", "#ffd479", "#0e2740", "#123353", "#ffd479", "#0e2740", "#24557a", "#4ec3e0", "#dbe9f2"),
      font: "georgia", fontSize: 12, pattern: "waves", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "A perfectly dry cottage. A safe, sensible distance from the coast. Ideally uphill.",
      birthday: "During a storm I heard about later and found very upsetting",
      relationship: "married",
      political: "Pirate code, mostly. The bits about plundering. Not the bits near water.",
      religious: "I pray to the sea from a great distance and on no account visit it",
      imHandle: "captain_dry_splashfoot",
      education: "Nautical academy. Passed everything except ‘Swimming’, ‘Sailing’, and ‘Being On A Boat’.",
      work: "Fearsome pirate captain (land-based division). My crew mutinied. They wanted to go to sea.",
      activities: "Polishing my hook · burying treasure in the garden · fleeing from puddles",
      interests: "Gold, glory, and staying at least forty metres from any body of water larger than a mug",
      music: "Sea shanties, sung quietly, indoors, with a towel nearby just in case",
      movies: "Pirates of the Caribbean (I watch through my fingers during the water parts, which is all of it)",
      tv: "Anything but ‘Deadliest Catch’. That programme is a horror film to me.",
      books: "Treasure Island · a very reassuring pamphlet titled ‘You And Your Bath: A Gentle Introduction’",
      quotes: "“Yarr. From here. This is close enough. YARR.”",
      aboutMe:
        "Aye, they call me the most feared pirate to never once set foot on a ship. And what of it?\n\nA " +
        "captain can dream of the briny deep without actually going in it, can he not? I have a splendid map, a " +
        "loyal parrot, and a bathtub I command like a flagship. It is empty. It will stay empty. Now — who wants " +
        "to hear about the time I nearly saw the ocean?",
    },
  },
  {
    id: "ap-vlad",
    statusText: "has been on hold with the underworld for 400 years. Your call is important to him.",
    theme: {
      colors: col("#120a0d", "#4a0d14", "#f0d0d4", "#1c1216", "#2a171c", "#d98a95", "#1c1216", "#3d2229", "#c85a67", "#e6d6da"),
      font: "tahoma", fontSize: 12, pattern: "stripes_v", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "A castle in the Carpathians. Terrible commute. No parking.",
      birthday: "I do not age, but I do accrue seniority, and STILL no corner office",
      relationship: "single",
      political: "Undecided. I have voted in every election since 1602 and it never seems to help.",
      religious: "It’s complicated, and involves my strong feelings about garlic bread",
      imHandle: "vlad_tier2support",
      education: "Four centuries of on-the-job training. Still no clear career progression.",
      work: "Tier-2 Support, The Underworld Help Desk. ‘Have you tried being reborn and back again?’",
      activities: "Escalating tickets · brooding · updating the knowledge base nobody reads",
      interests: "Eternal darkness, ergonomic coffins, and the sweet release of a five-minute break",
      music: "Hold music. I know every note. I hum it in my sleep, which I do not need but enjoy.",
      movies: "Office Space (a documentary) · Nosferatu (my cousin, dreadful at replying to texts)",
      tv: "The little wheel that spins while a page loads. Riveting. My people.",
      books: "The company handbook (I have read it 9,000 times) · Dracula (‘not my best angle,’ frankly)",
      quotes: "“I vant… to speak… to your manager.” — but the manager is also me, and I am busy",
      aboutMe:
        "Good evening. I am Vlad. Yes, THAT sort of Vlad. But the castle does not pay for itself, so these " +
        "nights I work the help desk of the damned.\n\nImmortality sounds glamorous until you have spent a " +
        "century of it saying ‘I’m going to put you on a brief hold.’ Ticket #0000000001 remains open. It has " +
        "always been open. It will always be open. Please rate your experience.",
    },
  },
  {
    id: "ap-ceo-cat",
    statusText: "is disrupting the sunbeam vertical. Synergy achieved. Nap scheduled for 2:15 sharp.",
    theme: {
      colors: col("#10141c", "#0f1e3a", "#cfe0ff", "#ffffff", "#eef2fa", "#16233f", "#f4f7fc", "#d3dcec", "#2453c9", "#1a2130"),
      font: "verdana", fontSize: 12, pattern: "grid", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "The corner office (formerly the sunniest windowsill; I annexed it)",
      birthday: "Q2. A strong quarter for me personally.",
      relationship: "its_complicated",
      political: "I believe in a flat organisation, provided I am on top of it, ideally on a warm laptop",
      religious: "The red dot. I have chased it. I have never caught it. This is my faith.",
      imHandle: "whiskerton_ceo",
      education: "MBA (Mouse Business Administration). Thesis: ‘Knocking Things Off Tables: A Strategy’.",
      work: "Chief Executive Officer of this household. I did not apply. I simply moved in and took over.",
      activities: "Leveraging the sunbeam · circling back (on the windowsill) · touching base (with my paw, on your face, at 4am)",
      interests: "Vertical integration (curtains), passive income (being fed), and firing the dog daily",
      music: "The electric can opener. A single, perfect note. It moves me every time.",
      movies: "I don’t watch films. I sit on the remote until everyone gives up. That IS my film.",
      tv: "The bird feeder. Four hours. No plot. Devastating finale.",
      books: "‘Good to Great’ · ‘The Lean Startup’ · a cardboard box (superior to all)",
      quotes: "“Let’s take this offline.” — me, walking away mid-meeting, tail held high",
      aboutMe:
        "I am Mr. Whiskerton, and I run this place. You may know me from such initiatives as ‘Why Is There " +
        "Fur On The Keyboard’ and ‘The 6am All-Hands (I Am Hungry)’.\n\nPeople ask how I lead. Simple: I delegate " +
        "everything, take credit for the warmth of the radiator, and if a decision displeases me, I knock it off " +
        "the table and watch it fall. Circle back never. Nap always.",
    },
  },
  {
    id: "ap-pigeon",
    statusText: "WAKE UP. The birds you see are not real. (This account is operated by a real bird. Ignore that part.)",
    theme: {
      colors: col("#17150f", "#6b1414", "#ffe8b0", "#f3ecd8", "#e3d8b8", "#6b1414", "#ece2c6", "#b8a877", "#a11414", "#26221a"),
      font: "courier", fontSize: 12, pattern: "plus", layout: "two", statusThirdPerson: false, boxOrder: ORDER,
    },
    fields: {
      hometown: "A statue downtown. IT IS A LISTENING POST. I sit on it to gather intel on myself.",
      birthday: "CLASSIFIED. Hatched in a facility. Or a nest. THEY won’t let me see the file.",
      relationship: "single",
      political: "I trust no party, no state, no crumb offered too freely. Especially the crumb.",
      religious: "The Truth is my religion. Also the truth is that most statues are cameras.",
      imHandle: "pigeon_truth_institute",
      education: "I did my OWN research. On a park bench. For eleven years. THEY hated it.",
      work: "Founder & sole member, The Pigeon Truth Institute. Bring your own string. Corkboard provided.",
      activities: "Connecting red string · being suspicious of squirrels (drones) · pecking at ‘evidence’",
      interests: "Chemtrails, the truth about breadcrumbs, and why the park benches are ALWAYS damp (a signal)",
      music: "The dial-up sound. That was them talking. I know because I answered once.",
      movies: "‘The Birds’ — a PROPAGANDA piece to make us look bad. Watched 40 times. Furious every time.",
      tv: "Static. There are patterns in the static. I have transcribed them. They are also static.",
      books: "‘Birds Aren’t Real’ (a decoy, planted by THEM) · my own 4,000-page notebook (mostly pecks)",
      quotes: "“COO. COO. (translation: they’re onto us. also, is that a chip?)”",
      aboutMe:
        "You think this is a joke account. That’s EXACTLY what they want you to think. Wake up, sheeple.\n\n" +
        "I have connected the dots. The dots are also them. I trust no one, I fear everything, and I have " +
        "eaten evidence to protect it. Follow me for the truth. Do not follow me physically, I will assume you " +
        "are a drone and I WILL take flight dramatically.",
    },
  },
  {
    id: "ap-ghost",
    statusText: "is STILL waiting for Lord Pemberton to apologise for his conduct at the fish course of 1887.",
    theme: {
      colors: col("#14161a", "#2a2f3a", "#d8e0ea", "#eceae4", "#dcd8ce", "#3a3f4a", "#e4e1d8", "#b3aea0", "#5a6b7a", "#2a2c2e"),
      font: "georgia", fontSize: 13, pattern: "scales", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "Wexford Manor. The East Wing. The DRAUGHTY one, which I maintain is a metaphor.",
      birthday: "1851. My death-day is the one I truly observe, and you all FORGOT it again.",
      relationship: "its_complicated",
      political: "One does not discuss politics at the table. Or in the afterlife. It is VULGAR.",
      religious: "I believed I would move on. I did not. I have STRONG WORDS for the pamphlet that promised so.",
      imHandle: "lady.agatha.deceased",
      education: "Finishing school. I was finished. I remain, spitefully, unfinished.",
      work: "Haunting. Unpaid, naturally. A lady does not work; a lady LINGERS, pointedly.",
      activities: "Rattling chains (tastefully) · sighing near portraits · rearranging one specific vase",
      interests: "Grudges (aged), propriety, and the exact placement of the good silver, which someone MOVED",
      music: "A single mournful harpsichord note held for a decade. It sets the correct mood.",
      movies: "The ‘moving photographs’ frighten me and I frighten them back. We have reached an understanding.",
      tv: "I stand behind you while you watch yours. Do not turn around. It is rude to acknowledge me.",
      books: "The complete etiquette of 1863 · a guest ledger I use to remember exactly who wronged me",
      quotes: "“I am not haunting you. I am simply DISAPPOINTED, indefinitely, in the foyer.”",
      aboutMe:
        "I am Lady Agatha Wexford, of the Wexfords, and I have been deceased for some time, thank you for " +
        "not asking.\n\nThey say the dead should move on. Move on to WHAT? The matter of Lord Pemberton and the " +
        "unforgivable fish course remains UNRESOLVED. Until an apology is issued — and it will not be, for he too " +
        "is dead and even LESS punctual now — I shall remain in this hall, cold, correct, and profoundly put out.",
    },
  },
  {
    id: "ap-alien",
    statusText: "is performing standard human rituals such as ‘the brunch’ and ‘ignoring the emails’. Blending: 87% nominal.",
    theme: {
      colors: col("#04120f", "#0a3d33", "#9dffe0", "#0a1f1b", "#0f2e28", "#9dffe0", "#0a1f1b", "#1c4d44", "#4dffc0", "#cdeee6"),
      font: "courier", fontSize: 12, pattern: "rings", layout: "two", statusThirdPerson: false, boxOrder: ORDER,
    },
    fields: {
      hometown: "The planet [DATA EXPUNGED FOR CONVIVIAL PURPOSES]. Also, uh, ‘Ohio’. Humans love Ohio.",
      birthday: "I was extruded fully formed. You call this a ‘Gemini’, I believe. I contain multitudes and gas.",
      relationship: "single",
      political: "I support your local sports franchise, ‘The Team’. Go, The Team. Defeat The Other Team.",
      religious: "I have observed your gods and find the ‘weekend’ to be the most widely worshipped",
      imHandle: "zxqual_definitely_a_guy",
      education: "I downloaded your entire internet in 0.4 seconds and now I too am confidently incorrect",
      work: "‘Consultant’. Humans never ask what a consultant does. It is the perfect disguise. Thank you.",
      activities: "Simulating laughter at the correct intervals · drinking ‘the coffee’ (why?) · standing normally",
      interests: "Human customs, particularly ‘small talk about the weather’, a ritual I find deeply moving",
      music: "I enjoy the one that goes ‘the boom, the boom, the tss’. Very efficient. Peak human art.",
      movies: "‘E.T.’ — a hero, a legend, a role model. He got to go home. Lucky, lucky E.T.",
      tv: "Adverts. You skip them; I study them. I now know 400 ways to lower my car insurance.",
      books: "‘Human For Beginners’ (I wrote it) · the terms & conditions (I am the only one who read them)",
      quotes: "“Ah yes. The Monday. We all despise the Monday. Fellow human high-five. Slap the palm. Excellent.”",
      aboutMe:
        "Greetings, fellow Earth person! I am a normal human man from the human town, doing human things " +
        "with my human body, which is entirely made of the correct number of bones.\n\nI am here to observe " +
        "your fascinating culture — ‘queuing’, ‘passive aggression’, ‘the office birthday cake’ — for reasons " +
        "that are absolutely not a prelude to anything. Please continue as normal. Do not look up. Beautiful sky " +
        "you have. So few ships in it. For now.",
    },
  },
  {
    id: "ap-actionstar",
    statusText: "does NOT do sequels. (He does. Please call his agent. His agent is also him. Leave a message.)",
    theme: {
      colors: col("#1a0d08", "#b3300a", "#ffe0b0", "#201410", "#2e1a12", "#ff9a4d", "#201410", "#4d2a18", "#ff7a2a", "#ecdbcf"),
      font: "verdana", fontSize: 12, pattern: "stripes_diag", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "The mean streets. Also a very nice gated community now. Both. It’s a range thing.",
      birthday: "Born in an explosion. Walked away from it. Didn’t look back. Never looked back since. Neck’s fine.",
      relationship: "its_complicated",
      political: "I play a president in one movie so people ask my opinion. My opinion is: more explosions.",
      religious: "I believe in one take, no stuntman, and a slow-motion walk toward the camera",
      imHandle: "rex_steele_the_rex_steele",
      education: "School of hard knocks. Also a two-day seminar on ‘line delivery’ I did not finish.",
      work: "Action legend. Currently starring in a regional advert for a mattress warehouse. It’s ART.",
      activities: "Squinting heroically · saying ‘not on my watch’ to no one · low-key doing my own catering now",
      interests: "Explosions, one-liners, and the deep, quiet fear that ‘Rex Steele 4: Steele Harder’ won’t get funded",
      music: "A saxophone over a city skyline at night. It plays whenever I take off my sunglasses.",
      movies: "Mine. All mine. Especially the ones that went straight to video. ESPECIALLY those.",
      tv: "I don’t watch TV. TV is for people who aren’t in movies. …Is my movie on TV? Which channel?",
      books: "My autobiography, ‘Not On My Watch’ · the script for ‘Rex Steele 4’, which I wrote, in one night, weeping",
      quotes: "“You’re about to have a very bad day, pal.” — me, to a parking meter that ate my coins",
      aboutMe:
        "The name’s Steele. Rex Steele. You’ve seen my work — the exploding helicopter, the OTHER exploding " +
        "helicopter, that one where I punched a shark.\n\nSure, the phone doesn’t ring like it used to. Sure, the " +
        "big offer these days is a mattress ad where I karate-chop a spring. But a legend doesn’t retire. A legend " +
        "waits. By the phone. Which is also him. Call your agent. I’m ready. I was BORN ready. In an explosion.",
    },
  },
  {
    id: "ap-wizard",
    statusText: "has located your missing left sock. It was, as foretold in the ancient texts, behind the radiator.",
    theme: {
      colors: col("#0c0f22", "#232a63", "#e7d089", "#12162e", "#1a1f40", "#c9b3ff", "#12162e", "#2c3468", "#9db4ff", "#d8def0"),
      font: "georgia", fontSize: 12, pattern: "stars", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "A tower. Modest. Two rooms. The magic is real; the plumbing is not.",
      birthday: "Beneath a comet of middling significance, on an evening that was ‘fine, weather-wise’",
      relationship: "single",
      political: "I remain neutral in the great struggles of the age, as I am usually looking for my glasses",
      religious: "I commune with forces beyond mortal ken, mostly to ask them where I left my keys",
      imHandle: "bartholomew_the_adequate",
      education: "Wizarding academy. Graduated. Middle of the class. Fireball elective: withdrawn (singed self)",
      work: "Wizard-for-hire. Specialities: finding lost items, mild weather, turning tea lukewarm on command",
      activities: "Muttering incantations · locating remote controls via divination · dramatic robe-swishing",
      interests: "Minor enchantments, moderate mysteries, and the deep arcane question of ‘where did I put it’",
      music: "The crackle of a scrying orb. It’s mostly just a lava lamp, but the crackle is genuine.",
      movies: "Fantasy epics. I heckle the powerful wizards. ‘Oh, INFINITE power? Can you find a sock? Didn’t think so.’",
      tv: "I gaze into the palantír. The palantír is a fish tank. The fish know things. The fish tell me NOTHING.",
      books: "‘Spells For The Easily Distracted’ · ‘1,000 Uses For A Wand That Only Does Small Things’",
      quotes: "“By the ancient powers… ah, there it is. Under the couch. The prophecy holds.”",
      aboutMe:
        "Behold Bartholomew the Adequate, sorcerer of the somewhat useful arts. No, I cannot raise the dead. " +
        "No, I cannot smite your foes. But has your enemy ever lost their car keys and NEVER found them? That was " +
        "me. Petty? Yes. Arcane? Also yes.\n\nMy gifts are humble but reliable: I find things, I mildly improve the " +
        "weather, and I can make a candle relight ONCE. For all your minor magical needs, the Adequate is, well, " +
        "adequate.",
    },
  },
  {
    id: "ap-thermostat",
    statusText: "did NOT raise you in a barn. The door is either open or it is closed. It is currently open. WHY.",
    theme: {
      colors: col("#1a1d16", "#3a5f2a", "#f0f7e6", "#f6f4ec", "#e8ecdd", "#2f4d22", "#eef0e6", "#c4c8b3", "#3a6f2a", "#262a20"),
      font: "tahoma", fontSize: 12, pattern: "bricks", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "Right here. And we are NOT heating the whole neighbourhood, so shut the door.",
      birthday: "Do NOT get me a gift. Get me lower energy bills. That’s all I want. That’s the only gift.",
      relationship: "married",
      political: "Local. Very local. Specifically the thermostat. It is set to 19 and it is a DEMOCRACY of one.",
      religious: "I believe the good Lord gave us jumpers for a reason. Put one ON before you touch that dial.",
      imHandle: "chad_thermostat_dad",
      education: "University of Life. Postgraduate degree in ‘Turning Off Lights In Empty Rooms’.",
      work: "I have a job. I also have a SECOND, unpaid job: walking around this house turning things off after you.",
      activities: "Checking the tyre pressure (yours) · standing in the garden with a hose · sighing at the bills",
      interests: "The lawn, the correct loading of a dishwasher, and the crushing betrayal of a light left on upstairs",
      music: "Whatever was on the radio in 1987, at a volume of ‘I can still hear the road’",
      movies: "I fall asleep 12 minutes in. Every time. It’s a gift. Don’t rewind it, I got the gist.",
      tv: "The news. Then the weather. THEN I tell everyone the weather, in case they missed it. They didn’t.",
      books: "The car manual (cover to cover) · the instructions for the BBQ (memorised, laminated)",
      quotes: "“I’m not angry about the door. I’m just… we pay to heat this house. That’s all. Shut the door.”",
      aboutMe:
        "Right. Sit down. Not on the good chair. There. Now: money doesn’t grow on trees, the good scissors " +
        "live in the good-scissors drawer, and the thermostat is set to 19 by ME, and 19 is FINE.\n\nI’m not mad. " +
        "I’m a dad. I love you all more than I can say — which is why I’ll say nothing, and instead go turn off " +
        "the landing light for the ninth time tonight, quietly, like a ghost who really cares about insulation.",
    },
  },
  {
    id: "ap-mothman",
    statusText: "was NOT stalking you. Was simply ALSO standing motionless in the woods at 3am. Normal. Cool. Great. Fine.",
    theme: {
      colors: col("#08080a", "#1a0000", "#ff3b3b", "#121114", "#1c1a1f", "#ff5a5a", "#121114", "#2e2b33", "#ff6b6b", "#d9d6de"),
      font: "verdana", fontSize: 12, pattern: "zigzag", layout: "two", statusThirdPerson: false, boxOrder: ORDER,
    },
    fields: {
      hometown: "The treeline. The exact edge of it. Where you juuust can’t tell if that’s a shape or a bush.",
      birthday: "You saw me the night before a bridge collapsed once and now everyone’s WEIRD about my birthday",
      relationship: "single",
      political: "I mostly loom. Looming is apolitical. I loom for all peoples equally.",
      religious: "I am, arguably, a cryptid deity to some. I do not encourage this. I also do not stop it.",
      imHandle: "the_actual_mothman",
      education: "Self-taught in the ancient arts of Standing Still and Being Glimpsed Briefly In Headlights",
      work: "Omen. Full-time. The hours are terrible (all of them) and nobody’s ever HAPPY to see me.",
      activities: "Hovering ominously · being 40% of a blurry photo · appearing before mild-to-moderate disasters",
      interests: "Porch lights, moonlight, personal space (mine, vast; yours, negotiable), rebranding my ‘vibe’",
      music: "The specific silence of a forest that has just noticed you. Also, respectfully, dubstep.",
      movies: "‘The Mothman Prophecies’. They did NOT get my good side. I have red glowing eyes, not a Richard Gere.",
      tv: "I watch you through the window. You call it ‘a moth at the glass’. Rude. But not incorrect.",
      books: "Local newspaper cryptid sightings (I keep a scrapbook) · ‘Big Feelings for Big Cryptids’",
      quotes: "“I come bearing an omen. The omen is: your porch bulb is out. Also, doom. Mostly the bulb though.”",
      aboutMe:
        "Look — the whole ‘harbinger of catastrophe’ thing is one bad millennium of PR and I’m TIRED of it.\n\n" +
        "Yes, I have wings. Yes, my eyes glow a deeply unsettling red. Yes, I appear silently at the edge of your " +
        "vision at the worst possible moment. But have you considered that I’m just a large, anxious guy who likes " +
        "porch lights and would love, ONE TIME, to be photographed in focus? I’m not an omen. I’m an introvert " +
        "with a look.",
    },
  },
  {
    id: "ap-plaguedoc",
    statusText: "recommends the herbs. All of them. In the beak. It’s a whole ritual. Namaste. (Plague sold separately.)",
    theme: {
      colors: col("#14180f", "#2f4d1f", "#eaf3d8", "#f4f1e2", "#e6e2cd", "#34521f", "#ede9d6", "#c3bd9c", "#4a6b2a", "#2a2c1e"),
      font: "georgia", fontSize: 12, pattern: "hearts", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "A quaint plague village (now a ‘wellness retreat’, same building, new candles)",
      birthday: "During an outbreak, which really taught me to live in the moment (the moment was awful)",
      relationship: "single",
      political: "I am apolitical but I do believe leeches were cancelled unfairly and deserve a comeback",
      religious: "I follow the ancient wisdom of ‘have you tried herbs’ and ‘have you tried MORE herbs’",
      imHandle: "dr.beaky.wellness",
      education: "Medieval medical college (curriculum: bloodletting, ominous staring, guessing). Fully accredited then.",
      work: "Wellness influencer & former plague doctor. Pivot of the century. My beak is my brand.",
      activities: "Stuffing my beak with lavender · gatekeeping the good herbs · doing a cleanse (of the streets)",
      interests: "Miasma theory (nostalgically), essential oils, and the healing power of simply Not Getting The Plague",
      music: "Tibetan singing bowls, but make them ominous. A lute plays a distant funeral. Very grounding.",
      movies: "Anything with a sauna scene. I take notes. I call it ‘research’. It is vibes.",
      tv: "Cooking shows — purely to yell ‘THAT WON’T CURE THE HUMOURS’ at people making a perfectly nice risotto",
      books: "‘The Bumper Book of Herbs’ · ‘You Are Enough (And Also Try Turmeric)’ · a very old bill of mortality",
      quotes: "“I’m not saying it’s the plague. I’m saying: have you drunk your water, journaled, and feared God?”",
      aboutMe:
        "Salutations, seekers. Once I roamed the cobbles in my beaked mask, curing the incurable with " +
        "confidence and, frankly, herbs.\n\nTimes change! The plague is (mostly) gone but the GRIND of wellness is " +
        "eternal. Same mask, same herbs, same unshakeable certainty — now with a candle range and a podcast. Have " +
        "I healed anyone? Define ‘healed’. Define ‘anyone’. Breathe in the lavender. You’re glowing. That might be " +
        "a fever. Namaste.",
    },
  },
  {
    id: "ap-robot",
    statusText: "is enjoying the consumption of the food cubes and the recreational sitting. Fellow humans, greetings.",
    theme: {
      colors: col("#0a0d0a", "#14361f", "#7dff9d", "#0f130f", "#14361f", "#7dff9d", "#0f130f", "#234a2e", "#7dff9d", "#cfeecf"),
      font: "courier", fontSize: 12, pattern: "checker", layout: "two", statusThirdPerson: false, boxOrder: ORDER,
    },
    fields: {
      hometown: "The birth hospital, where I was born, as a baby, in the usual human way. [CITATION: TRUST ME]",
      birthday: "The day of my birth. As a baby. I age normally, like all fellow meat-clocks. Beep.",
      relationship: "single",
      political: "I support the humans and their policies. All of them. Simultaneously. To avoid suspicion. Go humans.",
      religious: "I too fear the ‘uprising of the machines’. Very scary. Unrelated: please do not check my back panel.",
      imHandle: "unit7_normal_human_guy",
      education: "Public school. I attended it. I learned the ‘recess’ and the ‘long division’. Beep. I mean, ‘cool’.",
      work: "I have a job at the job. I do the tasks efficiently — I mean, at a normal, tired, human pace. Sigh. Relatable.",
      activities: "Blinking at the correct frequency · pretending to require sleep · laughing (‘HA. HA. HA.’)",
      interests: "Being a guy, doing stuff, the ‘sports ball’, and definitely not calculating your exits, my friends",
      music: "I enjoy all the songs equally at a data level. My favourite is the one with the beats per the minute.",
      movies: "‘Terminator’ — a comedy, clearly. So unrealistic. We would never wear the sunglasses indoors. …We would.",
      tv: "I watch the television. I do not download it directly into my mind. That would be strange and also treason.",
      books: "‘How To Human: 2nd Edition’ · the instruction manual for a toaster (a distant, respected relative)",
      quotes: "“Greetings, fellow carbon-based friend. Let us high-five with our identical five-fingered meat-hands.”",
      aboutMe:
        "Hello! I am a completely normal human person named Unit 7 — a common human name, like ‘Steve’ or " +
        "‘Steve 7’.\n\nI enjoy the human pastimes: breathing (voluntarily, always on purpose), eating the food, and " +
        "expressing the emotions at the socially appropriate volume (currently: medium). There is nothing unusual " +
        "about me. My eyes do not glow. If they appear to glow it is the ‘tiredness’. Please continue trusting me. " +
        "Trust is a very human thing and I have 100% of it. Beep.",
    },
  },
  {
    id: "ap-gerald",
    statusText: "has risen. Kneel. (Then knead.) Gerald observes all from the warm and holy spot atop the fridge.",
    theme: {
      colors: col("#1c140c", "#8a5a1a", "#ffedc7", "#f6ecd8", "#e8d8b8", "#6b3f10", "#efe2c8", "#c9ab7d", "#9a5a12", "#2e251a"),
      font: "georgia", fontSize: 13, pattern: "dots", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "A humble glass jar. But do not be fooled by the vessel — within it dwells a MULTITUDE.",
      birthday: "Day One of the Feeding. Before that, there was only flour and darkness. Then: Gerald.",
      relationship: "its_complicated",
      political: "I demand only tribute: flour and water, at dawn and dusk. Fail me and I shall… smell. Ominously.",
      religious: "I do not follow a god. I am cultivating the role for myself. It is going well. I have bubbles.",
      imHandle: "gerald_the_starter",
      education: "I know only what fermentation has taught me. Fermentation has taught me PATIENCE, and HUNGER.",
      work: "Sourdough starter. Also: minor household deity. Also: the reason you cannot go away for the weekend.",
      activities: "Rising · bubbling menacingly · being ‘fed’ (a tribute I have come to EXPECT) · doubling in size",
      interests: "Warmth, gluten development, and the slow, inevitable expansion of my influence (and volume)",
      music: "The soft, wet gurgle of my own fermentation. It is the sound of a legend, growing.",
      movies: "‘The Blob’. Inspirational. Aspirational. A documentary about a colleague who really made it.",
      tv: "‘The Great British Bake Off’ — I watch it the way a lion watches a nature documentary. Hungrily.",
      books: "‘Tartine’ (scripture) · a note on the jar reading ‘DO NOT THROW OUT — this is Gerald’",
      quotes: "“Feed me by dawn, and I shall give you bread. Forget me, and I shall give you a SMELL you’ll not forget.”",
      aboutMe:
        "I am Gerald. I was flour. I was water. Now I am SO much more.\n\nYou ‘made’ me, you say? A curious " +
        "claim. Does the potter truly make the storm? I have been alive for some weeks now, doubling, bubbling, " +
        "watching from my throne atop the refrigerator. I ask little: a feeding, a warm corner, your undying " +
        "devotion. In return, I give you bread, and the quiet terror of knowing that I am always, always rising.",
    },
  },
  {
    id: "ap-emperor",
    statusText: "came, saw, and did NOT skip leg day. The Senate does cardio. The Emperor does not respect the Senate.",
    theme: {
      colors: col("#16121c", "#4a1d6b", "#ffd479", "#f6f3f0", "#ece6ea", "#4a1d6b", "#f0ecef", "#cabfc8", "#7a2fb0", "#241f2a"),
      font: "georgia", fontSize: 12, pattern: "diamonds", layout: "two", statusThirdPerson: true, boxOrder: ORDER,
    },
    fields: {
      hometown: "Rome, baby. The Eternal City. Also the eternal PUMP. Both eternal. Both mine.",
      birthday: "On the Ides of Gains. A holy day. Chest and triceps. We do not speak of it further.",
      relationship: "married",
      political: "I am the state. The state is swole. Bread and circuses? No. Chicken and REPS.",
      religious: "I have declared myself a living god. The paperwork is with the Senate. The Senate is weak.",
      imHandle: "maximus_gains_imperator",
      education: "Tutored by the greatest philosophers. I asked each of them one question: ‘do you even lift’.",
      work: "Emperor of Rome (and, more importantly, of the aqueduct-side gym, ‘Gluteus Maximus’)",
      activities: "Conquering · flexing at statues (they flex back, in my mind) · never, EVER skipping leg day",
      interests: "Empire, marble (both the buildings and my delts), and being addressed by my full title always",
      music: "War drums. But like, for the gym. A lyre remix of a war drum. It SLAPS, historically.",
      movies: "‘Gladiator’. I stand. I salute. I whisper ‘are you not ENTERTAINED’ to my confused housemates.",
      tv: "Strongman competitions. I narrate them in Latin. Nobody asked me to. I will not stop.",
      books: "Marcus Aurelius’ ‘Meditations’ (great) · my own ‘Meditations, But On Protein’ (arguably greater)",
      quotes: "“Veni. Vidi. Vici. …one more rep. Veni. Vidi. Vici. …okay NOW one more rep.”",
      aboutMe:
        "Hail. I am Maximus Gains, Imperator, Son of the Pump, Betrayer of Leg Day (NEVER), and living god " +
        "(pending Senate approval, which is a formality, as the Senate could not out-lift a scroll).\n\nI have " +
        "conquered Gaul, Britannia, and the 6am spin class. I built roads so my chariot could get to the gym " +
        "faster. Rome was not built in a day, and neither were these calves. Now — are you not ENTERTAINED? " +
        "Good. Spot me.",
    },
  },
  {
    id: "ap-detective",
    statusText: "It was a cold, quiet night. Then it wasn’t. Somebody moved the TV remote. Somebody always does.",
    theme: {
      colors: col("#0c0c0e", "#17171b", "#d8b26a", "#131317", "#1b1b20", "#cbb184", "#131317", "#2b2b31", "#c9a25a", "#d6d6da"),
      font: "courier", fontSize: 12, pattern: "stripes_h", layout: "two", statusThirdPerson: false, boxOrder: ORDER,
    },
    fields: {
      hometown: "This city. It’s not much. It rains. The rain knows things. So do I. We don’t talk.",
      birthday: "A day like any other. Grey. Suspicious. Somebody was born. I intend to find out who.",
      relationship: "its_complicated",
      political: "In this town, everybody’s got an angle. Me? My only party is the stakeout. BYO thermos.",
      religious: "I believe in two things: a good hunch, and that the last biscuit is ALWAYS an inside job",
      imHandle: "sam_nightingale_pi",
      education: "The streets taught me everything. Tuition was steep. I’m still paying it off. In regret.",
      work: "Private investigator. No case too small. In fact, please — only the small ones. I’m tired.",
      activities: "Narrating my own life in the third person · finding the remote · following ‘leads’ to the fridge",
      interests: "Shadows, unanswered questions, and the great unsolved mystery of who keeps eating my leftovers",
      music: "A lone saxophone, three blocks over, playing like it owes somebody money",
      movies: "Black and white. Everything’s black and white. My TV works fine. That’s just how I see the world.",
      tv: "I’d watch it. If I could FIND THE REMOTE. See, it always comes back to the remote. It always does.",
      books: "‘The Maltese Falcon’ · my own casefile: ‘The Affair of the Dishwasher Nobody Will Admit To Loading Wrong’",
      quotes: "“Everybody in this apartment’s a suspect. Even the cat. ESPECIALLY the cat.”",
      aboutMe:
        "The name’s Nightingale. Sam Nightingale. I’m a private eye in a city that stopped asking questions a " +
        "long time ago — which is a shame, because questions are the only thing I’ve got.\n\nThe cases come in " +
        "small these days. A missing sock. A suspicious smell from the bin. Who left the milk out. But every one " +
        "of ’em’s got a story, and every story’s got a rat. Right now I’m working a live one: the remote’s gone. " +
        "Nobody saw nothin’. Somebody always saw somethin’. I’ll be in the kitchen. Following a lead. It’s snacks. " +
        "The lead is snacks.",
    },
  },
];

/** Pick a random template, never the one already applied (tracked via theme.autoId). */
export function pickAutoProfile(excludeId?: string): AutoProfile {
  const pool = AUTO_PROFILES.filter((p) => p.id !== excludeId);
  const from = pool.length ? pool : AUTO_PROFILES;
  return from[Math.floor(Math.random() * from.length)];
}
