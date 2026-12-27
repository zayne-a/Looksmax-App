// MewMax blog: one detailed post every few days to weekly, quality over
// quantity. Posts are data, rendered by src/app/blog. Add a post here and
// it flows into the index, sitemap, RSS feed and related links automatically.
// Rules: real app images only, no invented users, ratings, accuracy or
// earnings claims, portion maths must reconcile, en-GB spelling.
import { BLOG_IMAGES } from "@/lib/blog-images";
import { HOME_IMAGES } from "@/lib/home-images";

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
    slug: "how-ai-coach-works",
    title: "How the MewMax AI Coach Works",
    description:
      "How Coach reads your face scan, meals, tasks and the editable record it keeps about you, then gives you one clear next move and a daily plan built from your real day.",
    category: "AI Coach",
    date: "2026-12-27",
    readMins: 5,
    hero: HOME_IMAGES.shotCoach,
    heroAlt: "MewMax Coach chat giving the next move from the scan and routine",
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
