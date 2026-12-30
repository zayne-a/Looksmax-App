// MewMax blog: one detailed post every few days to weekly, quality over
// quantity. Posts are data, rendered by src/app/blog. Add a post here and
// it flows into the index, sitemap, RSS feed and related links automatically.
// Rules: real app images only, no invented users, ratings, accuracy or
// earnings claims, portion maths must reconcile, en-GB spelling.
import { BLOG_IMAGES } from "@/lib/blog-images";
import { COACH_COVER } from "@/lib/coach-cover";

export type BlogBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: [string, string][] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "image"; src: string; alt: string; caption: string; phone?: boolean }
  | { type: "callout"; title: string; text: string };

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  category: string;
  date: string; // ISO yyyy-mm-dd
  updated?: string;
  readMins: number;
  hero: string;
  heroAlt: string;
  keywords: string[];
  blocks: BlogBlock[];
  faq: [string, string][];
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "mewmax-community-debloat-challenge",
    title: "The MewMax Community: Challenges, the 7-Day Debloat Challenge and Climbing Together Honestly",
    description:
      "What the MewMax community actually is: challenges tracked from your own logs, the 7-day debloat challenge on Home, Forum, Knowledge and Products, and why there are no invented participant counts or ranks.",
    category: "Community",
    date: "2026-12-29",
    readMins: 7,
    hero: BLOG_IMAGES.mealToday,
    heroAlt: "MewMax today screen showing calories left, protein, carbs, sodium, water and recently logged meals",
    keywords: [
      "looksmaxxing community",
      "debloat challenge",
      "7 day debloat challenge",
      "jawline debloat",
      "face puffiness challenge",
      "MewMax community",
    ],
    blocks: [
      {
        type: "p",
        text: "Most looksmaxxing journeys die quietly. Not in a dramatic quit, but in a slow drift: the routine slips for two days, the meals stop being logged, the rescan gets postponed, and a month later the score is a screenshot in your camera roll instead of a direction. The problem is rarely knowledge. Almost everyone already knows sleep, sodium, protein and consistency matter. The problem is doing it alone, with nobody watching and no finish line close enough to care about. That is the gap the MewMax community exists to close: challenges you run alongside other people, tracked from your own real logs, with no invented numbers pretending the room is fuller than it is.",
      },
      { type: "h2", text: "What the community actually is" },
      {
        type: "p",
        text: "Community in MewMax is built around challenges first, conversation second. The current challenge sits on Home where you see it every day, next to your latest scan, your streak and your meals, because a challenge you have to go hunting for is a challenge you will forget. Alongside it, the Community area holds three things: Forum for discussion, Knowledge for learning material, and Products for the things people actually use. Free users can open the Community tab and see what is there, with Forum locked and Knowledge visible but locked, so the teaser is honest about what Pro opens instead of hiding the door entirely.",
      },
      {
        type: "p",
        text: "That structure is deliberate. A feed alone becomes entertainment within a week. A challenge alone becomes another private to-do list. Put together, the challenge gives the community a shared job with a deadline, and the community gives the challenge witnesses. You are not performing for an audience. You are climbing next to people doing the same unglamorous things: logging the meal, hitting the water, getting to bed on time.",
      },
      { type: "h2", text: "The 7-day debloat challenge" },
      {
        type: "p",
        text: "The first challenge is the 7-day debloat challenge, and it starts with debloat for a reason: it is the fastest honest feedback loop in the whole app. Fat loss takes weeks to show in a photo. Skin takes longer. But the water your face is holding tomorrow morning is largely decided by tonight: how much sodium you ate, how much water you drank, how late and how salty dinner was, and how you slept. Seven days is long enough to see the pattern in your own face and short enough that nobody needs superhuman motivation to finish it.",
      },
      {
        type: "p",
        text: "Joining is real, not decorative. You tap to join on Home and the app tracks your day one to day seven from your own logs and check-ins. There is no separate challenge diary to maintain. The meals you scan, the sodium and water in your day, your routine ticks and your check-ins are the challenge record. If you log nothing, the challenge shows nothing, because the challenge is only ever reading the same real data the rest of MewMax reads.",
      },
      {
        type: "image",
        src: BLOG_IMAGES.mealScan,
        alt: "MewMax meal scan result showing calories, macros and a debloat check for a plate of eggs avocado toast",
        caption:
          "Every scanned meal feeds the debloat check: sodium, protein, fibre and water read against tomorrow's face.",
        phone: true,
      },
      { type: "h2", text: "What debloat is, and what it is not" },
      {
        type: "p",
        text: "Debloating is about temporary water retention, not fat and not bone. A salty late dinner, low water through the day, alcohol, a short night of sleep and eating close to bed can all leave the face looking softer and puffier the next morning, with the jawline reading weaker than it really is. Run the opposite pattern for a week, steadier sodium, water spread through the day, dinner earlier and lighter on salt, sleep protected, and most people see their morning face get closer to their actual structure. The jaw that was hiding was often just water.",
      },
      {
        type: "p",
        text: "What debloat cannot do matters just as much. It does not change your bone structure, it does not remove facial fat, and it is not a medical treatment for swelling that has a medical cause. If puffiness is persistent, one-sided or painful, that is a question for a doctor, not a challenge. MewMax treats debloat as what it is: the fastest visible lever, and a daily habit loop that also happens to support the slower levers, because the same week that debloats you also teaches you your sodium, your protein and your sleep.",
      },
      { type: "h2", text: "How a challenge day runs" },
      {
        type: "steps",
        items: [
          [
            "Start from your scan",
            "Your latest face scan sets the baseline: PSL out of 8, Potential and the lever that matters most. The challenge is judged against your own starting point, never against somebody else's face.",
          ],
          [
            "Log the day as it happens",
            "Scan meals instead of reconstructing them at midnight. Sodium, protein, fibre and water build up in today's totals, and the debloat check reads them against tomorrow morning.",
          ],
          [
            "Tick the routine, check in honestly",
            "Your daily tasks and check-ins are the challenge record. A ticked task means done. An unticked one stays visible, because a challenge that quietly forgives everything teaches nothing.",
          ],
          [
            "Rescan in the same light",
            "At the end of the week, rescan front and side in plain, even light, the same conditions as your baseline. Same light, same angle, honest comparison. The guides and the how-the-scan-works page cover photo conditions in detail.",
          ],
        ],
      },
      { type: "h2", text: "Climbing together, honestly" },
      {
        type: "p",
        text: "Here is where MewMax refuses the usual tricks. Participant counts and ranks are shown only where a real count or rank exists. Where the backend has no honest number yet, no number is shown at all. There are no seeded members, no fake leaderboards, no invented streaks and no scripted encouragement pretending to be people. A small real room beats a large fake one, every time, because the entire value of community is that the other climbers are real.",
      },
      {
        type: "p",
        text: "You also never have to post your face to take part. Challenges run on logs, check-ins and routine completion. Sharing progress is your choice, and your scan photos are used only to create your result. They are not sold and not used to train models. For a lot of people that privacy line is the difference between joining and watching from outside, so it is stated plainly rather than buried in a policy page.",
      },
      {
        type: "image",
        src: COACH_COVER,
        alt: "Coach chat answering why the jaw is hiding, with jaw and skin levers",
        caption:
          "Coach reads the same logs the challenge tracks, so a salty, low-water day becomes tonight's fix, not next week's regret.",
        phone: true,
      },
      { type: "h2", text: "Forum, Knowledge and Products" },
      {
        type: "list",
        items: [
          "Forum: discussion with other members, sorted so real conversation surfaces. Locked for free users, with the unlock stated plainly instead of a blurred fake feed.",
          "Knowledge: learning material in one place, visible to free users so you can see what exists, with the content itself behind Pro.",
          "Products: what members actually use, shown as community information. A product only carries a Recommended by Coach label when your own audit supports it, never because it is popular.",
        ],
      },
      {
        type: "p",
        text: "The wider reading lives outside the app as well. The learn pages and the vault go deep on structure, skin, jaw and the vocabulary of the PSL scale, and the creator page explains how creators earn by bringing people into the climb. Community is where those ideas stop being reading and start being a week you actually finished.",
      },
      { type: "h2", text: "Why a shared deadline works" },
      {
        type: "p",
        text: "A private intention has no cost for slipping. A challenge has a shape: day three of seven, other people on the same day, a rescan booked by the calendar rather than by your mood. That shape converts the vaguest goal in looksmaxxing, look better eventually, into the smallest useful unit: tonight's dinner, today's water, this week's sleep. Coach joins the same loop, reading your scan lever, your meals and your ticks, so the next move it names is usually the exact thing the challenge needs from you today.",
      },
      {
        type: "p",
        text: "And when the week ends, it ends with evidence. Either the morning photos sharpened or they did not, and either way your logs explain why. That is a better outcome than motivation. Motivation fades by Thursday. A logged week with a same-light rescan is proof you can repeat, and repeating it is the whole game: debloat this week, protein and training next, skin and leanness over the months, each one a climb with a finish line.",
      },
      {
        type: "callout",
        title: "The honest limit",
        text: "Community cannot do the week for you, and MewMax will not fake the crowd to make it feel bigger. What it gives you is a real challenge, tracked from real logs, next to real people, with your face private unless you choose otherwise. That is general guidance for appearance and habits, not medical advice.",
      },
      { type: "h2", text: "Start with seven days" },
      {
        type: "p",
        text: "Scan your face for the baseline. Join the debloat challenge on Home. Log what you eat, drink the water, protect the sleep, and rescan in the same light on day seven. One honest week, climbed together, tells you more about your jaw than a month of reading about it.",
      },
    ],
    faq: [
      [
        "What is the MewMax community?",
        "The community is where members run challenges together, starting with the 7-day debloat challenge on Home, alongside Forum, Knowledge and Products. Joining a challenge is real: tap to join and the app tracks your day one to seven from your own logs and check-ins.",
      ],
      [
        "How does the 7-day debloat challenge work?",
        "You join on Home, then log meals, water, routine ticks and check-ins for seven days. The debloat check reads sodium, protein, fibre and water against tomorrow's face, and you rescan in the same light at the end of the week to compare honestly.",
      ],
      [
        "Are participant counts and ranks real?",
        "MewMax does not invent social proof. Where a real count or rank exists, it is shown. Where the backend has no honest number yet, no number is shown at all. There are no seeded members or fake leaderboards.",
      ],
      [
        "Do I have to post my face to take part?",
        "No. Challenges run on your logs, check-ins and routine completion. Sharing progress is your choice, and your scan photos are used only to create your result. They are not sold and not used to train models.",
      ],
      [
        "Is the community free?",
        "Free users can open the Community tab and see what is there, with Forum locked and Knowledge visible but locked. Pro opens the full community alongside the full face analysis, meal tracking and the daily Coach plan.",
      ],
    ],
  },
  {
    slug: "how-ai-coach-works",
    title: "How the MewMax AI Coach Works",
    description:
      "How Coach reads your face scan, meals, tasks and the editable record it keeps about you, then gives you one clear next move and a daily plan built from your real day.",
    category: "AI Coach",
    date: "2026-12-27",
    readMins: 5,
    hero: COACH_COVER,
    heroAlt: "Coach chat answering why the jaw is hiding, with jaw and skin levers",
    keywords: [
      "AI Coach app",
      "looksmaxxing coach",
      "PSL coach",
      "personalised daily plan",
      "face scan coach",
    ],
    blocks: [
      {
        type: "p",
        text: "A score tells you where you stand. It does not tell you what to do at 7 in the morning, what to eat tonight, or why your jaw looked softer today than yesterday. That is Coach's job. Coach is the part of MewMax that reads your face scan, your meals, your tasks and what it remembers about you, then gives you one clear next move and a daily plan built from your real day, not a template.",
      },
      { type: "h2", text: "What Coach reads" },
      {
        type: "list",
        items: [
          "Your face scan: PSL out of 8, Potential, region scores, strengths and the biggest lever between where you are and where you could be.",
          "Your meals: calories, protein, sodium, water and the debloat check from food you actually logged.",
          "Your tasks: exactly what is ticked and unticked today, at the times you set, including tasks you added yourself.",
          "Your record: the audit answers and memory you can see and edit, covering goals, products, schedule, budget and limits.",
        ],
      },
      {
        type: "p",
        text: "That combination is the whole point. A jaw lever means little until Coach knows sodium ran high yesterday and sleep was short. A skin lever means little until Coach knows which products you already use. Advice that ignores your day is just content. Advice built from your scan, your plate and your ticks is coaching.",
      },
      { type: "h2", text: "The audit: Coach asks before it advises" },
      {
        type: "p",
        text: "When Pro starts, Coach runs a grouped audit instead of guessing: your goal and deadline, skin, hair and body, the products you use, safety limits like allergies and medication, food, training, schedule and budget. Short answers, grouped so it stays quick on a phone. Coach then audits what you already own before recommending anything, so you stop buying products that fight each other.",
      },
      {
        type: "p",
        text: "Everything Coach remembers lives in one record you can open, search and edit. Change an answer, save it, and Coach messages you with what changed and what it means for your plan. Material changes, like a new allergy or a new goal, trigger a background audit and plan rebuild. Small wording changes just update what Coach knows. Nothing hidden, and no memory you cannot correct.",
      },
      { type: "h2", text: "The next move, then the day" },
      {
        type: "steps",
        items: [
          [
            "One next move",
            "Coach names the single most useful action right now, tied to your lever and your unticked tasks, so you always know what to do next.",
          ],
          [
            "Today first",
            "Your daily plan is built for today first: skin, style, food and training tasks at real times you can edit. The week refines in the background.",
          ],
          [
            "It adjusts daily",
            "Tick tasks, log meals, rescan, and tomorrow's plan is rebuilt from what actually happened, not from what a template assumed.",
          ],
        ],
      },
      {
        type: "p",
        text: "Ask Coach a question and the answer comes from the same picture: your latest scan with its date against the one before, your exact ticked and unticked tasks, your meals and water. If your plan is still building, Coach says so plainly instead of pretending an old plan is final. If a build fails, Coach says that too, and your current plan stays untouched until a better one is ready.",
      },
      { type: "h2", text: "An example: why is my jaw hiding?" },
      {
        type: "p",
        text: "Say your scan named jaw definition as a lever, yesterday's meals ran high in sodium, water was low and sleep was short. A generic app says drink water and mew. Coach connects the dots it can actually see: tonight, a low sodium dinner, water through the evening, lights out on time, and tomorrow's tasks already carry the fix. The jaw lever and the skin lever stay visible, so you know which problem each task is solving.",
      },
      { type: "h2", text: "What Coach will not do" },
      {
        type: "list",
        items: [
          "Invent progress. No fake streaks, no made up scores, no numbers you did not earn or log.",
          "Recommend products generically. A product is only labelled Recommended by Coach when your audit supports it, with the reason and safety limits attached.",
          "Hide its memory. The record Coach uses is the record you see, and you can edit or delete answers.",
          "Replace medical advice. Coach is general guidance for appearance, routine and habits, not a doctor or dermatologist.",
        ],
      },
      {
        type: "callout",
        title: "The honest limit",
        text: "Coach is only as good as what it can see. Scan in plain light, log the meals you ate, tick what you did, and keep your record current. Feed it real days and the next move gets sharper. Feed it nothing and even a good coach is guessing.",
      },
      { type: "h2", text: "Scan, eat, tick, ascend" },
      {
        type: "p",
        text: "The face scan finds the lever. The meal scan supplies the numbers that move it. Coach joins both, plus your tasks and your record, into one next move and a plan for today. That loop, repeated daily, is how a score becomes a result.",
      },
    ],
    faq: [
      [
        "What does the MewMax AI Coach read?",
        "Your face scan with PSL, Potential and region scores, your logged meals and water, your exact ticked and unticked tasks, and the editable audit record covering goals, products, schedule, budget and safety limits.",
      ],
      [
        "Can I edit what Coach remembers?",
        "Yes. Coach memory is one record you can open, search and edit. After you save, Coach messages you with what changed and how it affects your plan. Material changes trigger a background audit and rebuild.",
      ],
      [
        "How is Coach different from generic looksmaxxing advice?",
        "Generic advice ignores your day. Coach ties every next move to your scan lever, your meals, your tasks and your limits, so the plan changes when your real day changes.",
      ],
      [
        "Does Coach recommend products?",
        "Only from your audit. Coach first checks the products you already use, and a product is labelled Recommended by Coach only when your answers support it, with the reason and safety limits shown.",
      ],
    ],
  },
  {
    slug: "how-ai-meal-scanning-works",
    title: "How AI Meal Scanning Works: Calories and Macros From One Photo",
    description:
      "How MewMax turns a plate photo into calories, protein, carbs, fat and fibre, why portion grams matter more than the headline number, and how the debloat check connects food to tomorrow's face.",
    category: "Meal tracking",
    date: "2026-12-25",
    readMins: 8,
    hero: BLOG_IMAGES.mealPhoto,
    heroAlt: "Eggs and avocado toast on a plate, the example meal scanned in MewMax",
    keywords: [
      "AI meal scanner",
      "calorie tracker from photo",
      "macro tracker app",
      "food scan calories protein",
      "debloat check",
    ],
    blocks: [
      {
        type: "p",
        text: "Manual calorie counting dies on friction. Searching a database for every ingredient, guessing whether your rice was one cup or one and a half, weighing oil you cannot see. Most people quit inside two weeks, not because they lack discipline, but because the logging costs more effort than the meal. AI meal scanning removes that cost: one photo of the plate, and the app returns calories, protein, carbs, fat and fibre with the portion estimate behind every number. This post explains exactly how that works in MewMax, where the estimate can go wrong, and why the honest range matters more than a confident single number.",
      },
      { type: "h2", text: "Snap, check, save: the three steps" },
      {
        type: "steps",
        items: [
          [
            "Snap the plate",
            "Photograph the whole plate from above or at a slight angle, in decent light, with every item in frame. The model reads what the food is and how much of it there is relative to the plate. A hidden item is an uncounted item, so frame the full serving, including the side you would rather forget.",
          ],
          [
            "Check the breakdown",
            "MewMax splits the plate into items with estimated grams for each, then shows calories and macros per item and for the whole meal. This is the step most apps skip, and it is the step that keeps the number honest. If the portion looks off, you edit the grams before saving, and every macro rescales from the corrected portion.",
          ],
          [
            "Save to your day",
            "The meal lands in today's totals: calories left, protein, carbs, fat, fibre, sodium and water. Your coach reads the same numbers, so tomorrow's routine is built from what you actually ate, not from a template.",
          ],
        ],
      },
      {
        type: "image",
        src: BLOG_IMAGES.mealScan,
        alt: "MewMax meal scan result for eggs avocado toast showing 554 kcal, 22g protein, 40g carbs, 34g fat and a debloat check",
        caption:
          "The real MewMax meal scan screen. One plate photo becomes calories, colourful macros, a likely range and a debloat check.",
        phone: true,
      },
      { type: "h2", text: "A worked example: eggs avocado toast" },
      {
        type: "p",
        text: "Take the plate in the hero photo: two eggs on avocado toast. A lazy tracker might claim 620 kcal with 32g protein and 28g carbs. That number is impossible twice over. First, the macros do not add up: 32g protein, 28g carbs and 36g fat contain about 564 kcal, not 620. Second, eggs, avocado and toast in that portion cannot carry 32g of protein. Two large eggs give roughly 12 to 13g, two slices of whole wheat toast about 8g, and half an avocado about 1 to 2g. The honest plate sits near 22g protein.",
      },
      {
        type: "p",
        text: "MewMax derives calories from the macros themselves, using the standard energy values of 4 kcal per gram of protein and carbs, 9 per gram of fat and 2 per gram of fibre. The displayed maths always reconciles. The example plate reads 554 kcal with 22g protein, 40g carbs, 34g fat and 7g fibre, and the likely range of 530 to 560 kcal is shown next to it. That range is the truth about a photo: the camera cannot weigh the oil in the pan or measure the avocado to the gram, so the app says so instead of pretending.",
      },
      {
        type: "table",
        head: ["Item", "Estimated portion", "What it contributes"],
        rows: [
          ["Eggs, fried", "2 large, about 100g", "Most of the protein, part of the fat"],
          ["Whole wheat toast", "2 slices, about 64g", "Most of the carbs, some fibre"],
          ["Avocado", "Half to large half, 68 to 100g", "Most of the fat, fibre, potassium"],
          ["Cooking oil", "Counted as its own item when visible", "Pure fat calories people forget"],
        ],
      },
      { type: "h2", text: "Portion grams are the whole game" },
      {
        type: "p",
        text: "Every photo calorie estimate stands or falls on portion size. The same chicken breast is 165 kcal at 100g and 330 kcal at 200g, and no camera can weigh it. Good meal scanning therefore does three things. It estimates grams per item from visible anchors like egg count, slice count and plate size. It shows a confidence level and a likely range instead of one fake precise number. And it lets you correct the grams in one tap when you know better, because you were there and the model was not.",
      },
      {
        type: "p",
        text: "MewMax also caps impossible portions per food, so a misread egg never becomes 800g of egg, and it adds cooking oil or ghee as its own line item instead of hiding it in a footnote. Oil is where home cooking quietly doubles: one tablespoon is about 120 kcal, and it is invisible in the finished plate. A tracker that ignores it will flatter you every single day, and flattery is why people stop trusting trackers.",
      },
      {
        type: "image",
        src: BLOG_IMAGES.mealDraft,
        alt: "MewMax meal draft screen showing check before saving, servings stepper, calories with likely range and macro cards",
        caption:
          "Check before saving: servings, editable grams, confidence and a likely calorie range, so the estimate stays yours to correct.",
        phone: true,
      },
      { type: "h2", text: "Photo, label, barcode, or search" },
      {
        type: "p",
        text: "A photo is the fastest path for a cooked plate, but it is not always the most accurate tool. Packaged food carries printed nutrition values, and printed values beat any estimate. MewMax gives you four ways in, and picking the right one is part of honest tracking.",
      },
      {
        type: "list",
        items: [
          "Snap your plate for cooked meals: grams estimated, honest range shown, editable before saving.",
          "Scan a label when the packet prints the numbers: those values are used exactly, scaled by the portion you ate.",
          "Barcode lookup for packaged products: real product nutrition, fast, no photo guessing.",
          "Manual search for the simple things: one banana does not need computer vision.",
        ],
      },
      { type: "h2", text: "Why a face app tracks your food" },
      {
        type: "p",
        text: "MewMax scans two things: your face and your food. That is not two apps glued together. The face scan gives your PSL score out of 8 and your Potential, and the biggest lever between them is usually leanness, skin and debloat. All three are fed by what you eat. Protein decides whether training builds anything. Sodium, water and sleep decide whether your jaw looks sharp or soft tomorrow morning. Calories decide whether body fat, and with it facial fat, goes down at all.",
      },
      {
        type: "p",
        text: "So the meal tracker carries a debloat check: real sodium, protein, fibre and water from your logged day, read against tomorrow's face. A salty late dinner with low water is tomorrow's puffy photo. The coach sees the same data and adjusts the next day, protein target, water, routine, instead of repeating generic advice. Food tracking that never touches your plan is a diary. Food tracking that changes tomorrow is a system.",
      },
      {
        type: "image",
        src: BLOG_IMAGES.mealToday,
        alt: "MewMax meal tracker today screen showing calories left, protein, carbs, sodium, water and recently logged meals",
        caption:
          "Today at a glance: calories left, protein, carbs, sodium and water, all from meals you actually logged.",
        phone: true,
      },
      { type: "h2", text: "How to get a better scan" },
      {
        type: "list",
        items: [
          "Shoot from above or a slight angle so nothing hides behind anything else.",
          "Use plain light. Dim restaurant lighting is where portion estimates drift most.",
          "Keep the whole plate in frame, including sauces, sides and the drink if it has calories.",
          "Scan before you start eating. Half a plate estimates half a meal.",
          "Correct the grams when you know the portion. One honest edit beats a week of pretty numbers.",
          "Use the label or barcode for packaged food. Printed beats estimated, every time.",
        ],
      },
      {
        type: "callout",
        title: "The honest limit",
        text: "No photo tracker weighs your food. MewMax shows a likely range, a confidence level and editable grams because that is what the evidence supports. Treat the scan as a fast, correctable first estimate, watch the weekly trend against your weight and your face, and adjust portions when you know better. That is general tracking guidance, not medical advice.",
      },
      { type: "h2", text: "One Pro, both scans" },
      {
        type: "p",
        text: "Face scanning apps sell the score. Calorie apps sell the diary. MewMax puts both in one Pro because the motive is one thing: how you look and how you get there. Scan your face for the score and the lever. Scan your food for the numbers that move it. The coach joins them into a fresh routine every day. Start with the face scan, then let tomorrow's jaw start tonight.",
      },
    ],
    faq: [
      [
        "How accurate is AI meal scanning?",
        "It is an estimate built on portion grams read from a photo, so MewMax shows a likely range and confidence instead of one exact number. Correcting the grams when you know the portion makes it as accurate as your correction. Label and barcode scans use printed product values and are the most exact path for packaged food.",
      ],
      [
        "What macros does MewMax track from a photo?",
        "Calories, protein, carbs, fat and fibre per item and per meal, plus sodium and water across the day for the debloat check. Calories are derived from the macros so the maths always reconciles.",
      ],
      [
        "Can I edit the portion after scanning?",
        "Yes. Every item carries estimated grams you can change before saving, and servings scale the whole meal. Macros and calories rescale from your corrected portion.",
      ],
      [
        "Why does a PSL face app include a calorie tracker?",
        "Because leanness, skin and debloat are food driven. The face scan finds your biggest lever, the meal tracker supplies the protein, sodium, water and calorie data that moves it, and the coach builds tomorrow from both.",
      ],
    ],
  },
];

export function getPost(slug: string) {
  return BLOG_POSTS.find((p) => p.slug === slug);
}

export const BLOG_CATEGORIES = [...new Set(BLOG_POSTS.map((p) => p.category))];
