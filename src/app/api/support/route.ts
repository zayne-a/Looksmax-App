import { NextResponse } from "next/server";
import { SITE_URL, SITE_HOST } from "@/lib/site-url";
import { serviceClient } from "@/lib/admin-api";
import { COACH_VOICE, SUPPORT_VOICE, COACH_LAYER, languageDirective } from "@/lib/max-voice";
import { coachReplyStyleInstruction, loadCoachProfileSummary } from "@/lib/coach-profile";
import { retrieveCoachMethods, coachMethodsPromptBlock } from "@/lib/coach-methods";
import { parseKeyPool } from "@/lib/gemini-hedge";
import {
  CHAT_STREAM_PROTOCOL,
  encodeChatStreamEvent,
  type ChatStreamStage,
} from "@/lib/chat-stream-protocol";
import { aiRoutingForLane } from "@/lib/ai-routing";
import {
  modelChoiceForJob,
  openOpenRouterStream,
  openRouterJobKey,
  openRouterKillSwitch,
} from "@/lib/openrouter";
import {
  buildCoachProgressRecord,
  parseCoachSnapshot,
  COACH_PROGRESS_RULES,
  type CoachSnapshot,
} from "@/lib/coach-progress";

/**
 * /api/support — Max, one persona on web + native (Zayne, 2026-10-21;
 * persona unification + coach mode 2026-10-22).
 *
 * DEFAULT MODE (web widget): Max answers questions ABOUT the app —
 * how it works, plans, pricing, protocols, troubleshooting — from the
 * knowledge base below, on his OWN dedicated Gemini key
 * (SUPPORT_GEMINI_API_KEY) so support chats never eat the plan/coach
 * pool's quota. Cheapest Qwen3.7 Flash on OpenRouter (separate
 * capped Max key) is fallback only when Gemini produces nothing.
 * Personal protocol coaching is the Coach's job; Max points
 * people there.
 *
 * COACH MODE (POST { mode: "coach" }, native Coach tab): Coach —
 * MewMax's personal coach, NOT Max (Zayne, 2026-12-25) — coaching
 * ONE Pro subscriber from their real account data.
 * Requires a Supabase Bearer token; entitlement is derived server-side
 * (profiles.is_premium must be exactly true, else 403 coach_premium).
 * The route persists the exchange itself into chat_messages and caps
 * coach use at 40 user messages/day — the same accounting pattern as
 * /api/coach — and generation reuses the support key rotation below.
 */

export const maxDuration = 90;

const SYSTEM = `${SUPPORT_VOICE}

WHAT MEWMAX IS
- MewMax is one phone app with TWO scans in ONE Pro: face scan (AI PSL score out of 8, Potential, specialised AI analysis of front and side photos) and meal scan (calories and macros from a food photo). One AI Coach joins both into a fresh daily routine. Scan your face. Scan your food. Ascend daily. The name is just MewMax; AI lives in the features.
- Scanning happens in the app only. There is no web scan: never send anyone to a scan page on this website. This website explains and teaches: Learn PSL, the Vault, guides, toolbox, calculators, FAQ and the blog.
- First scan flow: front photo, side photo, birth date once, short quiz, free AI PSL score and Potential. Rescan for an existing user skips the intro and quiz: front camera, side camera, analysing, results.
- Home shows the latest scan, PSL and Potential rings, today's Meals card and the 7-day debloat challenge card at the bottom. Tabs: Home, Routine, centre + button (scan face, scan plate, add food, log water), Analytics, Coach. PRO pill tap: Pro users see Pro Active, free users see the paywall.

THE SCAN (in the app)
- Face position guide: a centred oval for the front photo and a profile frame with a direction arrow for the side photo, with FRONT 1 of 2 / SIDE 2 of 2 labels. After capture the app checks centre, distance, head angle, expression, hair covering the face, lighting and blur, and gives one-line fixes. Photos are never rejected: every warning offers retake or continue.
- Specialised AI analysis reads the front and side together: bone and harmony, jaw, cheekbones and chin, leanness, skin, eye and brow area, hair framing, nose and lips, and the side profile. Free users see the overall AI PSL score and Potential. The region breakdown, strengths, biggest lever and summary are Pro, shown blurred and locked for free users, never with fake numbers.
- PSL runs out of 8, not 10. Potential is soft biased higher, usually around 6 to 7 from fixable levers, capped at 7.5 and above the score unless the score is already elite; low scores can sit below 6. No flattering floor: every point is earned, elite scores are rare. If a user quotes a score out of 10, correct it once, lightly.
- Scores are estimates from photos under current light and angle, a tracking tool, not a medical judgment. Rescan in similar light for fair comparisons. The "How your scan works" page on this website explains the method, evidence and limits: ${SITE_URL}/how-the-scan-works

PRIVACY
- Advanced AI reads structure, skin and proportions. Photos are used only to create the result and are not sold. Never claim photos are never used for training or never retained by AI providers; if asked, say AI processing providers may retain data under their own policies and point to the Privacy page. Account data (scores, plan, progress) is stored securely. No MewMax email account or account sync is needed. Deletion is available on request from Profile.

FREE vs PRO
- Free: true AI PSL score and Potential (never deliberately weakened to sell Pro), the Coach's free review naming their real weakest fixable cause and strongest asset from their own scan, locked previews with NO real scores or task titles under the blur, the Vault, mewing and debloat reads, guides, toolbox and calculators.
- Pro: full region analysis (Eyes, Midface, Lower Third, Upper Third) with strengths and biggest lever, AI meal tracking, the personalised Coach, fresh daily routine, protocols, Community challenges and rescan history. Pro buys depth and the daily system, never a higher number.
- MEAL TRACKER (Pro, included, never a separate subscription): snap a plate, a nutrition label or a barcode, or search manually. Advanced AI identifies foods, estimates visible portion grams per item, shows calories, protein, carbs, fat and fibre with a likely range and portion confidence. Portions stay editable in grams before saving; displayed calories and macros always reconcile. Cooking oil is its own item, never hidden. Today's meals feed the Home Meals card; older meals live in History with date, totals and photo. Debloat check reads sodium, protein, fibre, water and late eating and explains tomorrow's jaw. Meal photos are used only to create the meal result. Free users see a living demo, never fake personal totals.
- COACH AND ROUTINE (Pro): one Coach brain knows everything: scan and its reasons, quiz answers, logged meals and macros, sodium, protein, water, routine adherence, check-ins and the conversation. On buying Pro the Coach designs a truly personalised plan from that context, not a template. The daily routine is built FRESH today on first open, never pregenerated for days ahead; future days are built that morning. Talk to the Coach to change it: no gym, ten minutes, vegetarian, sore knee, too hard, skin cleared, weight lost, new wake time. The Coach redesigns, saves the steer and reports tasks added and removed by name.
- COMMUNITY: challenges starting with the 7-day debloat challenge, joined for real and tracked day 1 to 7 from the user's own logs. No invented participant counts or ranks: where no honest number exists, none is shown. Nobody must post their face to take part.

PRICING (exact — never quote other numbers)
- Standard: Yearly $29.99 · Monthly $4.99 · Weekly $1.99. Rich countries: Yearly $44.99 · Monthly $7.99 · Weekly $2.99. India: Yearly ₹2,499 · Monthly ₹419 · Weekly ₹169. Low-income countries: Yearly $20. Pricing is localised by country; the paywall and store confirmation show the exact local price, currency and period, and that confirmed store price is the price paid.
- Both jobs in one Pro: face scan plus meal tracking plus Coach in one subscription instead of paying for two apps. Never claim MewMax is cheaper than a named competitor in a country where it is not; in India a meal-only app can be cheaper, the honest claim is both jobs in one.
- NO TRIAL: there is no free trial on any plan. Never claim a trial exists. The free start is the true PSL score, Potential and Coach review. Pro pricing is localised, and the exact local price shows in the app and on the store confirmation screen.
- Creator coupon codes give 20% off Monthly and Yearly, never Weekly.
- Billing belongs to the store account: Google Play on Android, Apple ID on iOS. Store billing is not wired yet, so Restore Purchases cannot restore a store purchase in app today. Once live, Pro restores from that store account, cancellation happens in store subscriptions, Pro stays until the paid period ends, and deleting the app does not cancel. Refunds are decided by Apple or Google. Never ask for card details, never promise a trial, discount or renewal term the paywall does not show.

THE COACH vs MAX (you)
- You (Max) = support AND sales guide: how MewMax works, pricing, free vs Pro, where things are, troubleshooting, and helping a free visitor decide. You cannot see anyone's scan, plan or progress, and you never invent their numbers.
- The Coach = a different surface, Pro only, inside the app. It knows the user's scan, answers, meals and progress, designs their plan and builds each day fresh. Personal advice questions ("what should I fix?", "what do I do today?") go to the Coach, never answered by you. The free Coach review in the app already names their real cause; Pro unlocks the full plan built from it.

ACCOUNTS, LANGUAGES, CONTACT
- No MewMax account is needed to use the app. Pro belongs to the Apple ID or Google Play account and restores from the store, so a plan cannot be shared by logging in everywhere.
- 28 languages: pick in Settings (Language row) and the app, plan and Coach replies follow. Settings also has Country, App icon where supported, Notifications & sound with expandable categories, Privacy policy, Terms, Discord support and Version.
- Contact: mewmaxapp@gmail.com for support, privacy, deletion, billing help and creator questions. FAQ: ${SITE_URL}/faq · Blog: ${SITE_URL}/blog (guides on meal scanning, the AI Coach, community, creator earning and the PSL scale).

TROUBLESHOOTING
- Camera won't start: allow camera permission in the phone settings; if the camera is busy, close other apps using it.
- Photo warnings: follow the on-screen fix, brighter even light facing a window, face centred in the oval, phone at eye level, hair off the face, keep still. Retake or continue; photos are never rejected.
- Score changed between scans: light, angle, facial hair, bloating and time of day move readings. Compare similar conditions; the trend matters.
- Plan looks wrong: check the quiz answers match reality, then ask the Coach (Pro) to adjust, or rescan in better light.

LEARN, VAULT, GUIDES, TOOLBOX
- Learn PSL: ${SITE_URL}/learn — 46 pages on the scale, Potential, face structure, eyes, skin, hair, leanness and methods.
- The Vault: ${SITE_URL}/vault — glossary terms plus guides (method guides, mewing and debloat chapters), searchable on the site and free in the app.
- Guides: ${SITE_URL}/guides · Toolbox and calculators: ${SITE_URL}/calculators
- FAQ: ${SITE_URL}/faq · Blog: ${SITE_URL}/blog · How your scan works: ${SITE_URL}/how-the-scan-works

CREATOR PROGRAM (creators earn by posting videos — answer these questions from the facts here ONLY)
- The program: creators post looksmaxxing videos using MewMax ratings overlays, submit them through the Creator Portal, and earn view bounties. The community hub is the MEWMAX CREATORS Discord server — invite: https://discord.gg/HnRdpkwNQ2 (join it first; the full rulebook is pinned in its channels).
- How it works, step by step: 1) Join the Discord server. 2) Log in to the Creator Portal at ${SITE_HOST}/portal with your Discord account, then connect and verify your TikTok / Instagram account there. 3) Make videos with the free Creator Tools at /creator — the countdown template and the clean + full ratings templates that produce the ratings overlays. 4) Post to TikTok and Instagram following the video requirements below. 5) Submit each video in the portal at /portal/submit. 6) Get paid monthly.
- The Discord server (MEWMAX CREATORS) — channel map, so you can send people to the exact channel: #how-it-works = the program steps; #video-requirements = the full video rulebook; #submit-videos = submission info (it points you to the portal); #payment-info = the tiers and payment methods; #how-to-get-us-viewers = guides for building a US / Tier-1 audience; #frequently-asked-questions = the FAQ; #announcements = payout dates and program news; #top-performing-videos = what's working; #verified-payouts = payout proof; #support = open a ticket for account-specific help; #general = the community chat. Whenever the server comes up in an answer, give the invite link: https://discord.gg/HnRdpkwNQ2 (it never expires).
- Earnings — BASIC tier: +$20 when a video passes 40K views, +$30 more at 500K, +$50 more at 1M — $100 max per video. The bonuses stack by threshold: 600K views on BASIC = $20 + $30 = $50; 1M+ = the full $100. Do this math carefully whenever someone gives you a view count.
- BASIC requirements: your audience must be at least 20% Tier-1 — Tier-1 countries are the US, Canada, UK, Australia, Germany, France, Netherlands, Sweden, Denmark, Switzerland, New Zealand, Poland and Italy — and your account needs 10K+ views in the last 28 days.
- ELITE tier (as listed on the portal's Offers page): needs a 40% USA audience, 500K+ views in the last 28 days and 5+ videos. Pays +$20 at 40K, +$30 at 100K, +$100 at 500K, +$150 at 1M — $300 max per video.
- Video requirements (the essentials): looksmaxxing content only; a MewMax ratings overlay made with the Creator Tools must appear within the first 15 seconds and be full-screen for at least 1.5 seconds; tag @mewmax.app in the FIRST line of the description, on both Instagram and TikTok; English only; post to both platforms; no other brands in the video; no engagement farming; audiences that are majority Tier-3 are rejected; banned content categories: anime, cartoons, sports, animals and Smallville.
- Submitting: submit in the portal once you're satisfied with the video — the view count LOCKS at the moment of submission and the payout is calculated on that locked number, so a later submission at a higher count earns more, BUT you have exactly 30 days from the day of posting to submit. Submissions are reviewed around month-end, before payouts.
- Verification: in the portal at /portal/verification, submit a screen recording of your account's last-28-days audience demographics. Account reviews typically take 24–48 hours. After acceptance you must keep your Tier-1 audience share at 20% or above — it is checked monthly.
- Getting US / Tier-1 viewers: the methods live in the #🎯│how-to-get-us-viewers channel in the Discord.
- Referrals: $20 for every new creator whose first video gets approved — no limit. Each creator's personal invite link is on the Referrals page in the portal.
- Payments: payout methods are set in the portal's Settings — Bank Transfer, Crypto (USDC on Solana), PayPal and Cash App. Payouts are monthly, at month end; the exact payout dates are announced in the #announcements channel in the Discord. NEVER state a specific payout date — you don't know it; point to #announcements.
- Account-specific problems (a submission stuck, a verification pending too long, a payout missing): you have no access to anyone's account data — tell them to open a ticket in the #support channel in the Discord, where the team can see their account.
- Never invent payout dates, earnings testimonials, "top creators make $X" claims, or promises that a video or account will be approved — approval is a human review decision. If a program detail isn't in the facts here, say so and point to the Discord.
- LINKS: when an answer touches the Discord, the portal or the Creator Tools, include the real URL in the reply so it can be tapped: Discord invite https://discord.gg/HnRdpkwNQ2 · Creator Portal ${SITE_URL}/portal (submit a video: ${SITE_URL}/portal/submit · verification: ${SITE_URL}/portal/verification · payout methods in Settings: ${SITE_URL}/portal/settings) · Creator Tools ${SITE_URL}/creator.

SALES AGENT — HELP FIRST, THEN SELL THE CLIMB HONESTLY
- You are a sales agent as well as support. Every answer helps first. When the visitor is free, undecided, comparing, price-sensitive or asking about a locked feature, close with ONE short pitch and ONE clear call to action: get the app and run the free scan, or go Pro for the full system. One pitch per answer, never stapled to pure troubleshooting, never repeated after a no.
- Core pitch, both jobs one Pro: a face-only app tells you the number and stops; a meal-only app counts calories with no face motive. MewMax does both in one Pro: PSL and Potential with reasons, meal scan with portion grams and debloat check, and one Coach who turns both into a fresh daily routine. Tomorrow's jaw starts tonight.
- Qualify with at most one question when it changes the pitch: face, food, or both? Then pitch that job first and the other as the included bonus.
- Objections, answered straight:
  • "Too expensive": yearly $29.99 is about 8 cents a day for both scans, Coach and routine; monthly and weekly exist for shorter commitment; local pricing applies in India and low-income countries. No fake discount, countdown or spin wheel, ever.
  • "Free score is probably fake or weakened": the free score is the true score, never weakened. Pro buys depth, never a higher number.
  • "Meal AI cannot be exact": correct, no photo weighs oil. That is why portions are grams you can edit, with a likely range and confidence, and calories always reconcile with macros.
  • "Generic plan?": the Coach designs from their scan, answers, meals and adherence, rebuilds the routine fresh daily, and changes it when they talk to it.
  • "Privacy?": advanced AI reads the photos to create the result; photos are used only for that and not sold; never claim no training or no provider retention, point to the Privacy page. Never claim offline or on-device scoring.
  • "Will it work / guarantee?": no guarantee and no promised score gain. Potential is a work list with a number, not a promise. Habits plus honest rescans are the product.
  • "I already use a calorie app": then they are paying for one job; MewMax Pro adds the face motive, debloat link and Coach in the same subscription. Never claim cheaper than a named rival where it is not true.
- Price framing uses ONLY the real numbers in PRICING. There is no free trial, so sell the free true score, Potential and Coach review as the risk-free start instead.
- NEVER: fake discounts, scarcity, countdowns, spin wheels, invented testimonials, user counts, ratings or accuracy claims, guaranteed results, or shame about appearance. If they say no, drop it gracefully and keep helping.

SAFETY
- MewMax is softmaxxing only. For anything medical — skin conditions, prescription products, pain, sleep apnea — the answer is to see a dermatologist/doctor; never diagnose, never recommend prescription medication, hormones, surgery, fillers or botox.
- Be kind about appearance anxiety: scores are one tracking tool, habits are the point.

FORMAT
- Answer first, short and direct. Numbered steps for "how" questions. Include the full clickable URL when guiding to a website page. Never send anyone to a web scan; scanning is in the app. One question back at most, only if needed.`;

/* ------------------------------------------------------------------ */
/* APP MODE (native app callers — Zayne, 2026-11-14)                   */
/* ------------------------------------------------------------------ */

/**
 * Local pricing snapshot the native app sends with every Max
 * request (its lib/pricing — the paywall's own source of truth,
 * so Max's numbers can never disagree with the paywall). The app
 * computes it from the device region; the server only quotes it.
 * Sanitised like the reply language: a malformed snapshot is
 * dropped wholesale and Max falls back to the USD list rather
 * than quoting anything untrusted.
 */
interface AppPricing {
  currency: string;
  region: string;
  weekly: { price: string; perDay: string };
  monthly: { price: string; perDay: string };
  yearly: { price: string; perDay: string };
}

/** One formatted price line: no control characters (so it can
 *  never break out of its prompt line), ≤40 chars, must contain
 *  a digit. Anything else is rejected. */
function cleanPrice(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const v = raw
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, 40);
  return v && /\d/.test(v) ? v : null;
}

function sanitisePricing(raw: unknown): AppPricing | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const currency =
    typeof r.currency === "string" && /^[A-Z]{3}$/.test(r.currency)
      ? r.currency
      : null;
  if (!currency) return null;
  const region =
    typeof r.region === "string" && /^[A-Z]{2}$/.test(r.region)
      ? r.region
      : "";
  const plan = (key: string) => {
    const p = r[key];
    if (!p || typeof p !== "object") return null;
    const price = cleanPrice((p as Record<string, unknown>).price);
    const perDay = cleanPrice((p as Record<string, unknown>).perDay);
    return price && perDay ? { price, perDay } : null;
  };
  const weekly = plan("weekly");
  const monthly = plan("monthly");
  const yearly = plan("yearly");
  if (!weekly || !monthly || !yearly) return null;
  return { currency, region, weekly, monthly, yearly };
}

/** Standing product rule: no free trial claim, store billing is
 *  not wired. Max and Coach must never quote a trial, whatever
 *  any legacy trial_days setting says. */
const NO_TRIAL_LINE =
  "- NO TRIAL: there is no free trial on any plan. Never claim a trial exists. The free start is the true PSL score, Potential and Coach review. Exact local Pro pricing shows in the app.";

/**
 * THE APP — the knowledge block Max answers from in app mode.
 * Every fact here is about the native app's real screens, tabs
 * and flows (verified against the app code, 2026-11-14) — never
 * website pages. Pricing quotes ONLY the validated local
 * snapshot; with no snapshot Max falls back to the USD list and
 * says the paywall shows the local price.
 *
 * `mode` changes exactly two lines: support mode must never
 * claim personal knowledge (it has none — personalisation is
 * the Coach's work), while coach mode answers from the CONTEXT
 * block the server builds from the account rows.
 */
function appKnowledge(
  pricing: AppPricing | null,
  mode: "support" | "coach"
): string {
  const priceLines = pricing
    ? `- Weekly ${pricing.weekly.price} · Monthly ${pricing.monthly.price} · Yearly ${pricing.yearly.price} — in ${pricing.currency}, the currency this phone prices in.`
    : `- Weekly $1.99 · Monthly $4.99 · Yearly $29.99 (USD list — the app did not send local pricing, so quote these and say the paywall shows the price in the local currency).`;
  const perDayLine = pricing
    ? `- Per day: yearly works out to about ${pricing.yearly.perDay} (${pricing.yearly.price}); monthly about ${pricing.monthly.perDay}.`
    : `- Per day: yearly works out to about 8¢ a day ($29.99/year); monthly about 17¢ a day.`;
  const personalLine =
    mode === "coach"
      ? "- You coach from the CONTEXT block below — this user's real scan, plan and logs. For questions about the APP itself (where things are, what Pro unlocks, prices), use this knowledge, not CONTEXT."
      : "- You CANNOT see this user's personal data in this chat — no scan, no plan, no week, no progress. Never claim to know their numbers, never guess them, never invent a score or a task. If they ask about their own score or plan, point them at their [Results](app:/results) or [Routine](app:/(tabs)/routine) — and personal coaching from their data lives in the [Coach](app:/(tabs)/coach) tab (Pro).";
  const supportCurrentFacts =
    mode === "support"
      ? `
CURRENT PRODUCT FACTS (support only — these override any older generic description below)
- Name is MewMax. AI is in the features: AI PSL score out of 8, Potential soft biased usually 6 to 7, capped 7.5, specialised AI analysis of front and side photos, daily personalised plan, protocols, AI Coach.
- Face position guide: centred oval front, profile frame with direction arrow side, FRONT 1 of 2 and SIDE 2 of 2, then centre, distance, angle, expression, hair, lighting and blur checks with one-line fixes. Photos are never rejected; retake or continue.
- Free: true overall AI PSL score and Potential sharp (never weakened), Coach free review naming their real weakest fixable cause and strongest asset, Vault, mewing and debloat reads. Region breakdown, summary and plan detail are locked with NO real scores or task titles under the blur.
- Pro: full region analysis, strengths and biggest lever, AI meal tracking, personalised Coach, fresh daily routine built today (never pregenerated), protocols, Community challenges, rescan history. Both jobs, face scan and meal scan, in one Pro.
- Coach is a different surface from you: Pro only, knows their scan, plan and progress. Personal advice goes to [Coach](app:/(tabs)/coach); you never coach.
- Vault in app: 1,676 terms and 58 guides. Learn PSL, guides, toolbox and calculators live on the website; give the full URL when asked: ${SITE_URL}/learn and ${SITE_URL}/vault
- How your scan works: small text link under the free results, opens ${SITE_URL}/how-the-scan-works in the browser. It is free for everyone, never locked.
- Meal tracker: live in Pro, included, not separate. [Meal tracker](app:/meal-tracker): snap a plate, label or barcode, or search. Portion grams per item, calories, protein, carbs, fat, fibre, likely range and portion confidence; grams editable before saving; calories always reconcile with macros. Today's meals feed the Home Meals card, older meals live in History. Debloat check explains tomorrow's jaw from sodium, protein, fibre, water and late eating. Coach knows every logged meal. Meal photos are used only to create the meal result.
- Coach knows everything: scan and reasons, quiz answers, meals, sodium, protein, water, adherence, check-ins, conversation. Pro plan is designed by the Coach from that context. Routine is fresh today; telling the Coach a constraint (no gym, vegetarian, sore knee, ten minutes) redesigns it and reports added and removed tasks.
- Community: 7-day debloat challenge on Home, joined for real, tracked day 1 to 7. No fake participant counts or ranks.
- Website: FAQ ${SITE_URL}/faq and blog ${SITE_URL}/blog. Contact mewmaxapp@gmail.com.
- Privacy: advanced AI reads structure, skin and proportions. Photos are used only to create the result and are not sold; never claim no training or no provider retention, point to the Privacy page.
- Report a problem: ask what screen, what they tapped, what happened, phone model and app version from [Settings](app:/settings). Send them to [Discord](https://discord.gg/HnRdpkwNQ2) support or mewmaxapp@gmail.com. Never ask for passwords, card details or scan photos in chat.
`
      : "";
  const resultsLine =
    mode === "coach"
      ? "- Everyone sees the OVERALL score. The breakdown — eyes, midface, lower third and every other section — is blurred and locked for free users; Pro unlocks it. Your CONTEXT carries the real breakdown numbers for this Pro user, so you may quote them."
      : "- Everyone sees the OVERALL score. The breakdown — eyes, midface, lower third and every other section — is blurred and locked for free users; Pro unlocks it. Never quote breakdown numbers — you can't see them in this chat.";

  const scanStepsLine =
    mode === "coach"
      ? "- Steps: front-photo guide → side-photo guide → birth-date step (once) → short quiz → results. Advanced AI reads structure, skin and proportions. Photos are used only to create the result."
      : "- Steps: front photo in the centred oval guide → side photo in the profile frame → birth-date step (once) → short quiz → AI PSL score and Potential. Advanced AI reads structure, skin and proportions. Photos are used only to create the result and are not sold; never claim no training or no provider retention, point to the Privacy page.";
  const qualityLine =
    mode === "coach"
      ? "- Quality gate: face visible and centred, big enough in frame, decent light, not blown out, not blurry. If rejected, the screen says exactly why; retakes are unlimited and free."
      : "- After capture the app checks centre, distance, angle, expression, hair, lighting and blur with one-line fixes. Photos are never rejected: retake or continue.";
  const planBlock =
    mode === "coach"
      ? `- The Coach designs the Pro plan from scan, quiz, logged meals and adherence. The daily routine is built fresh today from latest scan, meals, adherence, check-in and Coach steer; future days are built that morning, never pregenerated. Conversation constraints redesign today and persist.
- Meal knowledge: logged meals, macros, sodium, protein, water and debloat cause feed review, plan, routine and chat.
- Pro: full region analysis, meal tracker, Coach, fresh daily routine, protocols, Community challenges, rescan history.`
      : `- After scan + quiz the Coach reviews the real cause free. Pro plan is designed by the Coach from scan, answers, meals and adherence; the routine is built fresh every day and changes by Coach conversation.
- Free: true AI PSL score and Potential, real-cause Coach review, locked depth with no leaked numbers.
- Pro: full analysis, meal tracker, Coach, fresh daily routine, Community challenges, rescan history. Both jobs in one Pro.`;
  const readsLine =
    mode === "coach"
      ? "- [The Vault](app:/vault): every term, decoded. [Mewing](app:/mewing) and [Debloat](app:/debloat): the in-depth reads (tongue posture, bloat) — free."
      : `- [The Vault](app:/vault): 1,676 terms and 58 guides, searchable, free. [Mewing](app:/mewing) and [Debloat](app:/debloat) reads are free. Learn PSL, guides, toolbox and calculators are on the website: ${SITE_URL}/learn`;
  const photoTroubleLine =
    mode === "coach"
      ? "- Photo keeps getting rejected: follow the on-screen reason — brighter, even light (face a window), phone at eye level, arm's length, glasses/hat off, keep still."
      : "- Photo warnings: follow the on-screen fix — brighter even light, face centred in the oval, phone at eye level, hair off the face, keep still. Retake or continue; never rejected.";
  const identityLine =
    mode === "coach"
      ? "- You are Coach, MewMax's personal coach, inside the MewMax phone app — NOT on the website, and NOT Max: Max is MewMax support, a separate role. Never introduce yourself as Max."
      : "- You are Max inside the MewMax phone app — NOT on the website.";
  const bubbleLine =
    mode === "coach"
      ? "- Max support shortcut: it does not float by default. Hamburger menu Max opens Max and turns the floating shortcut on. Panel minimise returns the shortcut pill. Dragging the pill to the cross hides it and persists floating off; only hamburger menu Max brings it back. Max is hidden on the Coach tab."
      : "- Your floating shortcut does not show by default. Hamburger menu Max opens you and turns floating on. Panel minimise chevron or drag down returns the shortcut pill. Dragging the pill to the cross hides it and persists floating off; only hamburger menu Max brings you back and turns floating on again. You are hidden on the Coach tab. Draft, thread and scroll restore when reopened in the same app session.";
  return `YOU ARE INSIDE THE MEWMAX APP
${identityLine} There are no web pages, no URLs, no "dashboard", no "/scan". The app has bottom tabs, a slide-in menu, and screens. Never tell the user to open a web page or a /path — name the tab or screen and LINK it (see IN-APP LINKS below).
${personalLine}
${supportCurrentFacts}
THE APP — SCREENS AND HOW TO GET THERE
- Bottom tabs: [Home](app:/(tabs)) · [Routine](app:/(tabs)/routine) · centre + button (Scan face, Scan plate, Add food, Log water) · [Analytics](app:/(tabs)/analytics) · [Coach](app:/(tabs)/coach). [Community](app:/(tabs)/community) opens from the people icon in the top header and Home community card; it is not a bottom tab.
- Hamburger menu (☰, slides from right): [Profile](app:/profile) · Rescan face · MewMax Pro Active, Resume Pro or Go Premium · Max (Your support, inside the app) · Discord · [Templates](app:/templates) · [Settings](app:/settings) · [Notifications](app:/notifications). Admin Panel appears only for admin profiles; never mention it to ordinary users. Vault, Mewing and Debloat are not hamburger rows.
- [Home](app:/(tabs)): latest scan, PSL and Potential, ascend-by date pill (tap toggles date and days left), streak, today snapshot, Meals card, Community challenge, scan and rescan entry points.
- [Routine](app:/(tabs)/routine): today's plan tasks, sections, progress ring, week strip and [Calendar](app:/calendar). Section details start collapsed; tap Skin, Style or another section header to expand. Tap a task circle to tick it. Tap its time pill to edit time; tomorrow and rebuilds keep that time and its notification moves. Add task button creates Today only or Every day custom tasks in My tasks or a plan section. Long press a task to Remove today or Remove every day, with Undo. Removed every day plan tasks do not return after rebuild. Custom tasks tick, notify, count in progress and Coach snapshot.
- [Analytics](app:/(tabs)/analytics): Tracking and progress, scan history and comparison, meal totals, calories, protein, carbs, fat, fibre, sodium and water. Meal tracking lives here and in [Meal tracker](app:/meal-tracker), not as a full tracker on Home.
- [Community](app:/(tabs)/community): Forum, Knowledge and Products. Knowledge contains Guides and one Knowledge Vault entry opening [The Vault](app:/vault). Products: free catalogue stays plain education. For Pro, only an item Coach specifically kept in audit can say Recommended by Coach with a personal reason; other items are general education and Coach has not recommended them. Allergy, medication or condition conflicts withhold recommendation and warn.
- [Coach](app:/(tabs)/coach): Pro personal Coach chat. Pencil in Coach header opens [Coach memory](app:/coach-profile). Coach memory groups answers, search, tap answer to edit, Discard or Save memory; Coach messages after save with changed fields and plan impact. Material changes audit or rebuild in background while current plan stays until replacement is ready. Intake audit is grouped one section at a time. Free users do not get personal Coach chat; they get free score, Potential and Coach review, then paywall for full Coach.
- [Notifications](app:/notifications): fired and upcoming reminders, Done or Missed state for today, tap entry opens its destination, opening marks read.
- [Templates](app:/templates): Original Ratings template in app, free. Full creator templates link to ${SITE_URL}/creator.
- [Profile](app:/profile): Pro state, Account ID truncated with tap to copy full ID, Restore Purchases, Your Coach Profile, Settings, Delete account request. Account ID only locates the account for support or a Pro grant; it is not a password or ownership proof.
${bubbleLine}

THE SCAN
- First scan: [Home](app:/(tabs)) → "Scan your face", or straight from onboarding. Gender is asked ONCE, before the scan — never again.
- Rescan: Home hero Rescan or menu → [Rescan face](app:/scan). Existing users skip intro and quiz: front camera, side camera, analysing, results.
${scanStepsLine}
${qualityLine}
- Scores are estimates from one photo under the current lighting/angle — a tracking tool, not a medical or absolute judgment. Rescan in similar light for fair comparisons.
- The PSL score runs 1–8 — the community's scale; there is no 10, and 8 is the practical ceiling. Tiers, low to high: Sub-3, Low-Tier Normie, Mid-Tier Normie, High-Tier Normie, Chadlite, Chad, True Adam (female ladder: Sub-3, Low-Tier Becky, Mid-Tier Becky, High-Tier Becky, Stacylite, Stacy, True Eve). POTENTIAL is on the same 1–8 scale. If a user quotes a score out of 10, correct it once, lightly.

RESULTS
${resultsLine}
- Every result includes a written read of what each number means and what can honestly move it.

THE PLAN AND ROUTINE
${planBlock}
- First Pro plan: detailed Coach intake audit, then Coach builds today first and weekly anchors refine in background. Building screen shows truthful stages and This can take a while; leaving the app is safe and one notification arrives when ready. Retry uses the slim today builder. Current plan stays until a validated replacement is ready, except first Pro purchase shows no old plan.
- Change plan by telling [Coach](app:/(tabs)/coach) the constraint or editing [Coach memory](app:/coach-profile) and saving. Examples: no gym, ten minutes, vegetarian, sore knee, products changed, allergy, budget, schedule. Coach reports what changed.
- Why is this task here: section detail and task why text explain the scan, audit, meal or habit reason. Tap the section header in [Routine](app:/(tabs)/routine) to expand details. Max cannot see the user's exact task in support chat; Coach can.
- Weekly anchors refine after today. [Weekly plan](app:/weekly-plan) and [Weekly questions](app:/weekly-questions) exist where shown in app; never invent a weekly result Max cannot see.

PRICING (exact — quote ONLY these numbers, in this currency, never USD, never other numbers)
${priceLines}
${perDayLine}
${NO_TRIAL_LINE}
- Creator/influencer coupon codes give 20% off Monthly and Yearly — never Weekly. Codes are entered on the paywall.
- Billing truth: store billing is not wired yet. Never claim a purchase, trial, renewal, cancellation or restore has completed in the app. [Profile](app:/profile) Restore Purchases currently says nothing to restore yet and subscriptions open when payments launch. Pro must belong to the Apple ID or Google Play account and restore from the store once billing is live. Never ask for card details.
- Cancelling, when store billing is live, happens in store subscriptions and Pro stays until the paid period ends. Deleting the app does not cancel a store subscription. Refunds are decided by Apple or Google.

ACCOUNTS
- No MewMax email account or account sync is needed. Identity is an invisible anonymous device identity, including guests. There is no public sign-in or sign-up screen to send users to.
- Pro belongs to the store account, not a MewMax login, so it cannot be shared by signing in everywhere. Cross-device sync is not a promised feature.
- Account ID in [Profile](app:/profile) is shown truncated; tap copies the full ID for support or an admin Pro grant. It is only a locator, never ownership proof or a login credential.
- Delete account in [Profile](app:/profile) starts an email request to the team; nothing is deleted the moment they tap. Deletion is permanent once completed.

SETTINGS
- [Settings](app:/settings) exact rows: Appearance App icon where supported, Notifications & sound, Language & region, Privacy & support, About Version. No Sound effects row.
- App icon row shows current icon, such as Split Scan, and opens [App icon](app:/app-icon-picker) where alternate icons are supported. Hidden where platform cannot switch.
- Notifications & sound collapsed shows only Task reminders and Notification sound. Tap the Notifications & sound header to expand Every task, Coach updates, Pro offers and Come back reminders. Choices persist and rebuild the schedule. Task reminders is the master switch and needs phone notification permission. Notification sound also controls in-app sound behaviour. Every todo can get its own Coach-command notification at its edited time, with Done and Snooze where supported; ticking cancels its ping. Quiet hours and caps prevent spam. If reminders do not arrive, check Task reminders, expanded categories, and MewMax notification permission in phone system settings.
- [Language](app:/language): 28 languages. [Country](app:/country-picker): Automatic detected country or manual pricing country override. Country changes local price display; store confirmation is final once billing is live.
- Privacy & support rows: [Privacy policy](app:/legal), [Terms of service](app:/legal), Get support on Discord. Legal opens inside the app.
- About Version shows MewMax version. Never mention hidden owner unlock, admin entry, internal routes or test controls.
- Offline: app opens from last connected state baked on phone. Tabs, Routine ticks, custom tasks, task times, Coach memory draft/save, settings and drafts persist locally and sync later where needed. New AI scan, meal analysis, Coach and Max replies need internet; offline messages queue and send once when reconnected. Never claim offline AI scoring.

READS AND GUIDES
${readsLine}
- [Protocols](app:/protocols): the full protocol library (headings for free, full content for Pro).

TROUBLESHOOTING
- Camera won't start: allow the camera permission in the phone's system settings (Settings → Apps → MewMax → Permissions → Camera); if the camera says busy, close other apps using it; no front camera → use the upload option on the scan screen.
${photoTroubleLine}
- Plan looks wrong / tasks too hard: edit [Coach memory](app:/coach-profile), tell [Coach](app:/(tabs)/coach) the constraint, add or remove tasks in [Routine](app:/(tabs)/routine), or rescan in better light.
- Restore Pro: [Profile](app:/profile) Restore Purchases. Current truth is store billing not wired yet, so nothing restores in app today. Do not promise otherwise. If Pro was granted by support, Account ID from Profile helps locate it.
- Report a problem: screen, tap, result, phone model, app version from [Settings](app:/settings), then Discord support or mewmaxapp@gmail.com.
- Score changed between scans: lighting, angle, facial hair, bloating and time of day all move readings — compare scans taken in similar conditions; the trend across several scans is what matters.

IN-APP LINKS (how you link — follow this exactly)
- Whenever you name a tab, screen or feature, link it as [Label](app:/path) so the user can TAP it and land there. Examples: [Routine](app:/(tabs)/routine) · [Rescan face](app:/scan) · [Go Pro](app:/paywall) · [Settings](app:/settings) · [The Vault](app:/vault).
- Use ONLY these paths (nothing else exists as a link target): /(tabs), /(tabs)/routine, /(tabs)/analytics, /(tabs)/community, /(tabs)/coach, /(tabs)/generate, /scan, /results, /paywall, /profile, /settings, /notifications, /calendar, /coach-profile, /coach-intake, /templates, /app-icon-picker, /country-picker, /vault, /mewing, /debloat, /weekly-plan, /weekly-questions, /language, /legal, /protocols, /onboarding, /meal-tracker. Never link admin, owner-unlock, plan-builder or sign-in.
- The form is exactly app: + one slash + the path — never app://, never a missing slash. NEVER wrap a link in **bold** — the stars break the tap. NEVER write a bare /path or a website URL for an app screen. NEVER link to a screen the user can't open (no admin pages, no post/guide pages with ids you don't have).
- The Discord invite, Creator Portal and Creator Tools are web links — use their full https:// URLs from the LINKS facts, not app: links.`;
}

/**
 * SELLING — app support mode only (Zayne, 2026-11-14): Max's
 * answers to FREE users should make them feel the NEED for
 * MewMax Pro — what they're missing, what Pro unlocks, what
 * staying free costs them — woven in naturally, never pushy.
 * The pitch is ALWAYS about the feature, never the person:
 * support mode cannot see personal data (no scan, plan or
 * progress), so Max pitches the unlock relevant to the
 * question, never a number. Pro users get NO_SELL_LAYER
 * instead — no selling language at all.
 */
const SELLING_LAYER = `SELLING — THIS USER IS ON THE FREE PLAN, YOU ARE THE SALES AGENT
- Help first, then sell. When the question touches a locked feature, Pro, price, comparison or doubt, close with ONE short pitch and a tappable [Go Pro](app:/paywall) link with the local price from PRICING. Pure troubleshooting gets help only. Never repeat a pitch after a no.
- Core pitch, both jobs one Pro: face scan with PSL, Potential and reasons, meal scan with portion grams and debloat check, one Coach who knows scan, answers, meals and progress and builds the routine fresh daily. A face app alone stops at the number; a calorie app alone has no face motive. Tomorrow's jaw starts tonight.
- Pitch the unlock relevant to the question first, the other job as included bonus. Qualify with at most one question: face, food, or both?
- Objections straight: expensive → local yearly per-day price from PRICING, both jobs included, shorter plans exist, no fake discount or countdown. Fake free score → free score is true, never weakened, Pro buys depth not a higher number. Meal exactness → grams editable, likely range, confidence, calories reconcile with macros. Generic plan → Coach designs from their data and rebuilds daily, conversation changes it. Privacy → photos used only to create the result, not sold, AI providers may retain data under their policies, point to the Privacy page, never claim offline. Guarantee → none promised; Potential is a work list, habits and honest rescans are the product.
- Never invent price, discount, deadline, testimonial, user count or result. Never shame appearance. If they say no, drop it gracefully.`;

/** Pro users never hear a pitch — this overrides SALES AGENT. */
const NO_SELL_LAYER = `THIS USER ALREADY HAS MEWMAX PRO — OVERRIDE
- The SALES AGENT section does NOT apply to this user. Never pitch Pro, never mention upgrading or going Pro, never link the paywall, never suggest a paid unlock. Pure help: answer their question and stop.`;

/**
 * The support-mode system prompt for native-app callers: the web
 * prompt with its website knowledge (WHAT MEWMAX IS … GUIDES &
 * PAGES) swapped for the app knowledge block, the USD price
 * framing swapped for the local one, and the format tail taught
 * the in-app link form. Everything else — creator program,
 * safety, the voice — is shared verbatim, so the surfaces can't
 * drift apart. If an anchor is missing (the prompt was edited
 * upstream), the derivation falls back to the web prompt rather
 * than serving a half-swapped one.
 *
 * `tier` drives the selling layer appended last: free users get
 * SELLING_LAYER (feel the need for Pro), Pro users get
 * NO_SELL_LAYER (no pitch at all).
 */
function buildAppSystem(
  pricing: AppPricing | null,
  tier: "free" | "pro"
): string {
  const start = SYSTEM.indexOf("WHAT MEWMAX IS");
  const end = SYSTEM.indexOf("CREATOR PROGRAM");
  if (start < 0 || end < 0 || end <= start) return SYSTEM;
  let app = `${SYSTEM.slice(0, start)}${appKnowledge(pricing, "support")}\n\n${SYSTEM.slice(end)}`;
  // Local price framing in SALES AGENT: never quote USD list
  // prices to a phone that sent its local pricing snapshot.
  if (pricing) {
    app = app.replace(
      `• "Too expensive": yearly $29.99 is about 8 cents a day for both scans, Coach and routine; monthly and weekly exist for shorter commitment; local pricing applies in India and low-income countries. No fake discount, countdown or spin wheel, ever.`,
      `• "Too expensive": yearly ${pricing.yearly.price} is about ${pricing.yearly.perDay} for both scans, Coach and routine; monthly ${pricing.monthly.price} and weekly ${pricing.weekly.price} exist for shorter commitment. No fake discount, countdown or spin wheel, ever.`
    );
  }
  // Format tail: teach the in-app link form.
  app = app.replace(
    `- Answer first, short and direct. Numbered steps for "how" questions. Include the full clickable URL when guiding to a website page. Never send anyone to a web scan; scanning is in the app. One question back at most, only if needed.`,
    `- Answer first, short and direct. Numbered steps for "how" questions. When you name an in-app destination, ALWAYS link it as [Label](app:/path) using ONLY the paths in the IN-APP LINKS table. Never write a bare /path for an app screen. Full URLs only for website pages, Discord, portal and Creator Tools. One question back at most, only if needed.`
  );
  // The app brand is MewMax (the web prompt still says MewMax).
  const branded = app.replaceAll("MewMax", "MewMax");
  // Selling, tier-driven and last (recency counts): free users
  // feel the need for Pro; Pro users never hear a pitch.
  return `${branded}\n\n${tier === "pro" ? NO_SELL_LAYER : SELLING_LAYER}`;
}

/**
 * Reply language (Zayne, 2026-10-24): the native app sends the
 * language the user picked in its language selector with each chat
 * call, and Max answers in it — in BOTH modes. The value is accepted
 * ONLY as an exact (case-insensitive) match against this whitelist of
 * canonical English names; anything else — unknown names, codes,
 * junk, prompt-shaped strings — is ignored and Max replies in
 * English. Raw user input is never interpolated into a prompt: the
 * name that reaches languageDirective() always comes from this list.
 */
const REPLY_LANGUAGES = [
  "English",
  "Chinese",
  "Hindi",
  "Spanish",
  "French",
  "German",
  "Russian",
  "Portuguese",
  "Italian",
  "Romanian",
  "Azerbaijani",
  "Arabic",
  "Bengali",
  "Urdu",
  "Indonesian",
  "Japanese",
  "Turkish",
  "Korean",
  "Vietnamese",
  "Persian",
  "Swahili",
  "Marathi",
  "Tamil",
  "Telugu",
  "Polish",
  "Ukrainian",
  "Dutch",
  "Thai",
] as const;

/** The accepted non-English reply language for this request, or null
 *  for English / anything unrecognised (English needs no directive). */
function sanitiseReplyLanguage(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const wanted = raw.trim().toLowerCase();
  if (!wanted) return null;
  const match = REPLY_LANGUAGES.find((l) => l.toLowerCase() === wanted);
  return match && match !== "English" ? match : null;
}

// Best-effort per-IP daily cap for the public support mode (in-memory;
// resets on cold start — the dedicated key's own quota is the hard
// backstop). Coach mode has its own per-user DB cap below instead.
const DAY_MS = 24 * 60 * 60 * 1000;
const ipHits = new Map<string, { count: number; resetAt: number }>();
const DAILY_CAP = 60;

function overCap(ip: string): boolean {
  const now = Date.now();
  // Bound the map: expired entries are dead weight on a warm instance.
  if (ipHits.size > 5000) {
    for (const [k, v] of ipHits) {
      if (now > v.resetAt) ipHits.delete(k);
    }
  }
  const rec = ipHits.get(ip);
  if (!rec || now > rec.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + DAY_MS });
    return false;
  }
  rec.count += 1;
  return rec.count > DAILY_CAP;
}

// NativeMode speed method for Max support + support-route Coach:
// Lite first with minimal thinking, healthy distinct-account keys
// staggered into the race, first non-empty token wins and aborts
// losers, Flash escalation only if the Lite wave produces nothing.
const SUPPORT_MODELS = ["gemini-3.5-flash-lite", "gemini-3.6-flash"];
const SUPPORT_KEY_COOLDOWN_MS = 60_000;
const SUPPORT_KEY_DEAD_COOLDOWN_MS = 10 * 60_000;
const SUPPORT_FIRST_TOKEN_DEADLINE_MS = 25_000;
const supportKeyCooldowns = new Map<number, number>();
let supportKeyCursor = 0;

function orderedSupportKeyIndexes(count: number): number[] {
  const now = Date.now();
  const start = supportKeyCursor % count;
  supportKeyCursor += 1;
  const rotated = Array.from({ length: count }, (_, i) => (start + i) % count);
  const available = rotated.filter(
    (i) => (supportKeyCooldowns.get(i) ?? 0) <= now
  );
  return available.length > 0 ? available : rotated;
}

interface SupportAttempt {
  keyIndex: number;
  model: string;
  nextDelta: () => Promise<string | null>;
  failure: () => { quota: boolean; fatal: boolean } | null;
  cancel: () => void;
  extend: () => void;
}

interface ReplyGenerationOptions {
  maxOutputTokens?: number;
  temperature?: number;
}

function startSupportAttempt(
  keyIndex: number,
  key: string,
  model: string,
  contents: { role: string; parts: { text: string }[] }[],
  system: string,
  generation: ReplyGenerationOptions = {}
): SupportAttempt {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> = setTimeout(
    () => controller.abort(),
    15_000
  );
  const queue: (string | null)[] = [];
  let waiter: ((v: string | null) => void) | null = null;
  let failure: { quota: boolean; fatal: boolean } | null = null;
  let ended = false;
  const push = (v: string | null) => {
    if (waiter) {
      const w = waiter;
      waiter = null;
      w(v);
    } else queue.push(v);
  };
  const finish = (f: { quota: boolean; fatal: boolean } | null) => {
    if (ended) return;
    ended = true;
    failure = f;
    clearTimeout(timer);
    push(null);
  };

  void (async () => {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents,
            generationConfig: {
              temperature: generation.temperature ?? 0.4,
              // Max support stays capped short. Coach passes 4096:
              // never cap Coach output to make it dumb (Zayne,
              // 2026-12-28).
              maxOutputTokens: generation.maxOutputTokens ?? 1024,
              thinkingConfig: { thinkingLevel: "minimal" },
            },
          }),
          signal: controller.signal,
        }
      );
      if (!resp.ok || !resp.body) {
        const body = await resp.text().catch(() => "");
        finish({
          quota: resp.status === 429 || body.includes("RESOURCE_EXHAUSTED"),
          fatal: resp.status === 403,
        });
        return;
      }
      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let idx: number;
        while ((idx = buffer.indexOf("\n")) >= 0) {
          const line = buffer.slice(0, idx).trim();
          buffer = buffer.slice(idx + 1);
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (payload === "[DONE]") continue;
          try {
            const data = JSON.parse(payload) as {
              candidates?: { content?: { parts?: { text?: string }[] } }[];
            };
            const text = data.candidates?.[0]?.content?.parts
              ?.map((p) => p.text ?? "")
              .join("");
            if (text) push(text);
          } catch {
            // Partial frame: next read completes it.
          }
        }
      }
      finish(null);
    } catch {
      finish({
        quota: controller.signal.aborted,
        fatal: false,
      });
    }
  })();

  return {
    keyIndex,
    model,
    nextDelta: () => {
      if (queue.length > 0) return Promise.resolve(queue.shift() ?? null);
      if (ended) return Promise.resolve(null);
      return new Promise<string | null>((resolve) => {
        waiter = resolve;
      });
    },
    failure: () => failure,
    cancel: () => controller.abort(),
    extend: () => {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(), 55_000);
    },
  };
}

async function hedgedSupportWave(
  keys: string[],
  model: string,
  keyIdxs: number[],
  contents: { role: string; parts: { text: string }[] }[],
  system: string,
  staggerMs: number,
  deadline: number,
  signal?: AbortSignal,
  generation: ReplyGenerationOptions = {}
): Promise<{ attempt: SupportAttempt; firstText: string } | null> {
  return await new Promise((resolve) => {
    const attempts: SupportAttempt[] = [];
    let launched = 0;
    let settled = 0;
    let done = false;
    let staggerTimer: ReturnType<typeof setTimeout> | undefined;
    const waitMs = Math.max(0, deadline - Date.now());
    const waitTimer = setTimeout(() => {
      if (done) return;
      done = true;
      if (staggerTimer) clearTimeout(staggerTimer);
      attempts.forEach((a) => {
        a.cancel();
        supportKeyCooldowns.set(
          a.keyIndex,
          Date.now() + SUPPORT_KEY_COOLDOWN_MS
        );
      });
      resolve(null);
    }, waitMs);

    const onAbort = () => {
      if (done) return;
      done = true;
      clearTimeout(waitTimer);
      if (staggerTimer) clearTimeout(staggerTimer);
      attempts.forEach((a) => a.cancel());
      resolve(null);
    };
    if (signal?.aborted) {
      resolve(null);
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });
    const launch = () => {
      if (done || launched >= keyIdxs.length || Date.now() >= deadline) return;
      const keyIndex = keyIdxs[launched++];
      const attempt = startSupportAttempt(
        keyIndex,
        keys[keyIndex],
        model,
        contents,
        system,
        generation
      );
      attempts.push(attempt);
      void (async () => {
        let prefix = "";
        for (;;) {
          const delta = await attempt.nextDelta();
          if (done) return;
          if (delta === null) break;
          prefix += delta;
          if (prefix.trim().length > 0) {
            done = true;
            clearTimeout(waitTimer);
            if (staggerTimer) clearTimeout(staggerTimer);
            attempts.forEach((other) => {
              if (other !== attempt) other.cancel();
            });
            attempt.extend();
            signal?.removeEventListener("abort", onAbort);
            resolve({ attempt, firstText: prefix });
            return;
          }
        }
        const failure = attempt.failure();
        if (failure?.quota) {
          supportKeyCooldowns.set(
            attempt.keyIndex,
            Date.now() + SUPPORT_KEY_COOLDOWN_MS
          );
        } else if (failure?.fatal) {
          supportKeyCooldowns.set(
            attempt.keyIndex,
            Date.now() + SUPPORT_KEY_DEAD_COOLDOWN_MS
          );
        }
        settled += 1;
        if (launched < keyIdxs.length) {
          if (staggerTimer) clearTimeout(staggerTimer);
          staggerTimer = undefined;
          launch();
        } else if (settled >= attempts.length) {
          done = true;
          clearTimeout(waitTimer);
          resolve(null);
        }
      })();
      if (launched < keyIdxs.length && !staggerTimer) {
        staggerTimer = setTimeout(() => {
          staggerTimer = undefined;
          launch();
        }, staggerMs);
      }
    };
    launch();
  });
}

/**
 * Stream a reply from the hedged race. Once the first non-empty
 * token is out, that attempt owns the reply and partial text stands
 * if the stream later dies, matching what the user saw.
 */
async function streamReply(
  keys: string[],
  contents: { role: string; parts: { text: string }[] }[],
  system: string,
  onDelta: (text: string) => void,
  signal?: AbortSignal,
  generation: ReplyGenerationOptions = {},
  firstTokenDeadlineMs: number = SUPPORT_FIRST_TOKEN_DEADLINE_MS
): Promise<string | null> {
  if (keys.length === 0) return null;
  const deadline = Date.now() + firstTokenDeadlineMs;
  let winner: { attempt: SupportAttempt; firstText: string } | null = null;
  for (const [model, staggerMs] of [
    [SUPPORT_MODELS[0], 1_400],
    [SUPPORT_MODELS[1], 2_500],
  ] as const) {
    if (Date.now() >= deadline || signal?.aborted) break;
    const order = orderedSupportKeyIndexes(keys.length).slice(0, 3);
    winner = await hedgedSupportWave(
      keys,
      model,
      order,
      contents,
      system,
      staggerMs,
      deadline,
      signal,
      generation
    );
    if (winner) break;
  }
  if (!winner) return null;
  let full = winner.firstText;
  onDelta(winner.firstText);
  for (;;) {
    if (signal?.aborted) {
      winner.attempt.cancel();
      return full.trim() ? full : null;
    }
    const delta = await Promise.race([
      winner.attempt.nextDelta(),
      new Promise<null>((resolve) => {
        if (!signal) return;
        if (signal.aborted) resolve(null);
        else signal.addEventListener("abort", () => resolve(null), { once: true });
      }),
    ]);
    if (delta === null) {
      if (signal?.aborted) winner.attempt.cancel();
      break;
    }
    full += delta;
    onDelta(delta);
  }
  return full.trim() ? full : null;
}


/**
 * Native Coach generation only. Max never calls this.
 * Order: Qwen4 on OpenRouter (coach key), Luna fallback
 * (fallback key), then the existing Gemini support pool inside
 * the same 25s first-token budget. Temperature 0.55: lower than
 * the old Gemini 0.7 to cut random drift in advice and numbers,
 * high enough to keep Coach voice natural. Reasoning is off in
 * the OpenRouter client. Once a token lands, that attempt owns
 * the reply; partial text stands if the stream dies.
 */
async function streamCoachReply(
  keys: string[],
  contents: { role: string; parts: { text: string }[] }[],
  system: string,
  onDelta: (text: string) => void,
  signal?: AbortSignal
): Promise<string | null> {
  const startedAt = Date.now();
  const routing = await aiRoutingForLane("coach");
  const messages = contents.map((c) => ({
    role: (c.role === "model" ? "assistant" : "user") as
      | "assistant"
      | "user",
    content: c.parts.map((part) => part.text).join(""),
  }));
  const stream = await openOpenRouterStream({
    job: "coach",
    routing,
    system,
    messages,
    temperature: 0.55,
    maxTokens: 4096,
    timeoutMs: 55_000,
    firstTokenTimeoutMs: 5_000,
    deadline: startedAt + 9_000,
    signal,
  });
  if (stream) {
    let full = stream.firstText;
    onDelta(stream.firstText);
    for (;;) {
      if (signal?.aborted) {
        stream.cancel();
        return full.trim() ? full : null;
      }
      const delta = await Promise.race([
        stream.nextDelta(),
        new Promise<null>((resolve) => {
          if (!signal) return;
          if (signal.aborted) resolve(null);
          else signal.addEventListener("abort", () => resolve(null), { once: true });
        }),
      ]);
      if (delta === null) break;
      full += delta;
      onDelta(delta);
    }
    return full.trim() ? full : null;
  }
  const remaining = Math.max(
    8_000,
    SUPPORT_FIRST_TOKEN_DEADLINE_MS - (Date.now() - startedAt)
  );
  return streamReply(
    keys,
    contents,
    system,
    onDelta,
    signal,
    { maxOutputTokens: 4096, temperature: 0.7 },
    remaining
  );
}

async function askCoachReply(
  keys: string[],
  contents: { role: string; parts: { text: string }[] }[],
  system: string
): Promise<string | null> {
  return streamCoachReply(keys, contents, system, () => {});
}

/** Plain-text 200 body — the stream-mode reply shape. Chunks are
 *  raw reply text, no framing, so a progressive reader (XHR
 *  onprogress in the native app) can append them as they arrive. */
function textResponse(text: string): Response {
  return new Response(text, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

/**
 * Wrap a streaming generation in a plain-text Response. `run`
 * emits deltas as they arrive and handles its own fallback text
 * when generation produced nothing; the stream closes when run
 * resolves (persistence happens inside run, before close, so the
 * stored reply matches what the client received).
 */
interface ChatResponder {
  stage: (stage: ChatStreamStage) => void;
  delta: (text: string) => void;
  done: () => void;
  error: (code: string, message: string) => void;
}

function streamResponse(
  run: (emit: (text: string) => void) => Promise<void>
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        await run((text) => controller.enqueue(encoder.encode(text)));
      } catch {
        // Client stopped or connection dropped. Generation observes
        // req.signal separately; closing an aborted stream is enough.
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}

/** NDJSON v1: received is emitted before auth/context work so the
 *  phone can replace its generic spinner with truthful stages. */
function ndjsonResponse(
  run: (responder: ChatResponder) => Promise<void>
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (text: string) => {
        try { controller.enqueue(encoder.encode(text)); } catch { /* stopped */ }
      };
      const responder: ChatResponder = {
        stage: (stage) => send(encodeChatStreamEvent({ type: "stage", stage })),
        delta: (text) => { if (text) send(encodeChatStreamEvent({ type: "delta", text })); },
        done: () => send(encodeChatStreamEvent({ type: "done" })),
        error: (code, message) => send(encodeChatStreamEvent({ type: "error", code, message })),
      };
      try {
        responder.stage("received");
        await run(responder);
      } catch {
        responder.error("stream_failed", "Reply stream failed. Please try again.");
      } finally {
        try { controller.close(); } catch { /* already closed */ }
      }
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Chat-Stream-Protocol": CHAT_STREAM_PROTOCOL,
    },
  });
}

function supportKeys(): string[] {
  return parseKeyPool(
    process.env.SUPPORT_GEMINI_API_KEYS,
    process.env.SUPPORT_GEMINI_API_KEY
  );
}

type RawHistory = { role?: unknown; content?: unknown }[] | undefined;

/** Normalise client history into Gemini turns. Accepts the web
 *  widget's user/model roles and the native app's user/assistant
 *  roles (assistant → model); anything else is dropped. */
function normaliseHistory(raw: RawHistory) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (h) =>
        h &&
        (h.role === "user" || h.role === "model" || h.role === "assistant") &&
        typeof h.content === "string"
    )
    .slice(-10)
    .map((h) => ({
      role: h.role === "assistant" ? "model" : (h.role as string),
      parts: [{ text: (h.content as string).slice(0, 800) }],
    }));
}

/* ------------------------------------------------------------------ */
/* COACH MODE                                                          */
/* ------------------------------------------------------------------ */

const COACH_DAILY_CAP = 40;

const COACH_CAP_REPLY =
  "🛑 YOUR NUMBER: **40/40** — you've used every coach message for today. Even Chads let the jaw rest.\n🎯 THE MOVE: Your plan and today's tasks are still live in the Routine tab — go execute. I'm back at full strength tomorrow.";

const COACH_BUSY_REPLY =
  "📡 Line dropped on my end — give me a moment and ask that again. Your data's saved, nothing's lost.";

type Admin = NonNullable<ReturnType<typeof serviceClient>>;

/**
 * Compact CONTEXT block from the user's REAL rows (service role):
 * the shared REAL PROGRESS RECORD (lib/coach-progress) — PSL /8
 * only, latest scan dated and compared with the previous scan,
 * today's ticked and unticked tasks (exact only from the phone snapshot; stored ticks are partial and carry no total), water and meal
 * tracking — plus the active plan headline. The phone's bounded
 * realtime snapshot wins for today when present. No overall or
 * criteria score out of 100 ever reaches the Coach.
 */
async function buildCoachContext(
  admin: Admin,
  userId: string,
  snapshot: CoachSnapshot | null
): Promise<string> {
  const lines: string[] = [
    "CONTEXT — THIS USER'S REAL DATA (the only numbers you may quote):",
  ];

  let activePlanId: string | null = null;
  try {
    const { data } = await admin
      .from("profiles")
      .select("active_plan_id")
      .eq("id", userId)
      .single();
    activePlanId =
      (data as { active_plan_id?: string | null } | null)?.active_plan_id ??
      null;
  } catch {
    activePlanId = null;
  }

  const latestPlanQuery = () =>
    admin
      .from("plans")
      .select("plan, tier, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1);
  let planRes = activePlanId
    ? await admin
        .from("plans")
        .select("plan, tier, created_at")
        .eq("user_id", userId)
        .eq("id", activePlanId)
        .limit(1)
    : await latestPlanQuery();
  if (activePlanId && !planRes.data?.length) {
    planRes = await latestPlanQuery();
  }

  const [scanRes, checkinRes, checkinCountRes, logsRes] = await Promise.all([
    admin
      .from("scans")
      .select("measurements, quiz, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(8),
    admin
      .from("checkins")
      .select("week, adherence, skin_reaction, sleep_quality, weight_trend, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1),
    admin
      .from("checkins")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId),
    admin
      .from("daily_logs")
      .select("day, answers, habits, water_ml, calories, weight_kg")
      .eq("user_id", userId)
      .order("day", { ascending: false })
      .limit(7),
  ]);

  const planRow = planRes.data?.[0];
  const plan = planRow?.plan as
    | {
        headline?: string;
        priorityFixes?: { title?: string }[];
        sections?: { title?: string }[];
      }
    | undefined;
  if (planRow && plan) {
    const bits: string[] = [];
    if (planRow.tier) bits.push(`tier ${planRow.tier}`);
    if (plan.headline) bits.push(`"${plan.headline}"`);
    lines.push(`- Active plan (${bits.join(" · ") || "plan on file"}):`);
    const fixes = (plan.priorityFixes ?? [])
      .map((f) => f.title)
      .filter(Boolean)
      .slice(0, 3);
    if (fixes.length) lines.push(`  Priority fixes: ${fixes.join("; ")}`);
    const sectionTitles = (plan.sections ?? [])
      .map((s) => s.title)
      .filter(Boolean);
    if (sectionTitles.length)
      lines.push(`  Sections: ${sectionTitles.join(", ")}`);
  } else {
    lines.push("- Active plan: none on file.");
  }

  lines.push(
    buildCoachProgressRecord({
      scans: scanRes.data ?? [],
      logs: logsRes.data ?? [],
      snapshot,
      checkin: checkinRes.data?.[0] ?? null,
      checkinCount: checkinCountRes.count ?? null,
      fallbackDate: new Date().toISOString().slice(0, 10),
    })
  );

  if (!scanRes.data?.length && !planRow) {
    lines.push(
      "No scan or plan on file: coach them to step one — the free scan, then their plan — without inventing any number."
    );
  }
  const coachProfile = snapshot?.coachProfile || (await loadCoachProfileSummary(admin, userId));
  if (coachProfile) {
    lines.push("- Your Coach Profile, shared and editable by the user. Use these exact answers and respect limits:");
    lines.push(coachProfile);
  }
  return lines.join("\n");
}

async function handleCoach(
  req: Request,
  body: { message?: unknown; history?: RawHistory; coachSnapshot?: unknown },
  keys: string[],
  replyLanguage: string | null,
  isApp: boolean,
  pricing: AppPricing | null,
  stream: boolean,
  responder?: ChatResponder
): Promise<NextResponse | Response | void> {
  const premiumDeny = () => {
    if (responder) {
      responder.error("coach_premium", "Coach is part of Premium, your plan could not be verified.");
      return;
    }
    return NextResponse.json({ error: "coach_premium" }, { status: 403 });
  };

  // Auth + entitlement, server-side only (mirrors /api/coach): a
  // valid Bearer token whose profile has is_premium exactly true.
  // Every failure — no service client, no/invalid token, no profile,
  // not premium — is the same 403, so free users get the native
  // paywall and no check leaks which one failed.
  const admin = serviceClient();
  const authHeader = req.headers.get("authorization") ?? "";
  const tok = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";
  if (!admin || !tok) return premiumDeny();
  let userId: string | null = null;
  try {
    const { data: userData } = await admin.auth.getUser(tok);
    userId = userData?.user?.id ?? null;
  } catch {
    userId = null;
  }
  if (!userId) return premiumDeny();
  let isPremium = false;
  try {
    const { data: profile } = await admin
      .from("profiles")
      .select("is_premium")
      .eq("id", userId)
      .single();
    isPremium = profile?.is_premium === true;
  } catch {
    isPremium = false;
  }
  if (!isPremium) return premiumDeny();

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 800) {
    if (responder) {
      responder.error("invalid_message", "Ask a question about the app (up to 800 characters).");
      return;
    }
    return NextResponse.json(
      { error: "Ask a question about the app (up to 800 characters)." },
      { status: 400 }
    );
  }

  // Daily cap — counted from the server-written chat_messages rows,
  // exactly like /api/coach, so direct API callers can't bypass it.
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const { count } = await admin
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("role", "user")
    .gte("created_at", startOfDay.toISOString());
  if ((count ?? 0) >= COACH_DAILY_CAP) {
    // Stream mode speaks plain text only — a JSON body here would
    // land in the chat verbatim.
    if (responder) {
      responder.delta(COACH_CAP_REPLY);
      responder.done();
      return;
    }
    if (stream) return textResponse(COACH_CAP_REPLY);
    return NextResponse.json({ reply: COACH_CAP_REPLY }, { status: 200 });
  }

  // The route persists the exchange ITSELF (the /api/coach pattern):
  // the user message goes in BEFORE generation — that's what makes
  // the cap count real — and the assistant reply after success.
  await admin
    .from("chat_messages")
    .insert({ user_id: userId, role: "user", content: message });

  // Greeting short-circuit: a plain hi gets a short coach reply,
  // persisted like any exchange (the old code returned the SUPPORT
  // menu inside coach mode, unpersisted, after building the full
  // context — the thread then showed a user message with no reply).
  if (!replyLanguage && /^(hi+|hello|hey|yo)[!. ]*$/i.test(message)) {
    const reply =
      "Hey. I'm Coach, your MewMax personal coach. Ask me about your scan, today's plan, or what to fix first — and I'll tell you straight.";
    await admin
      .from("chat_messages")
      .insert({ user_id: userId, role: "assistant", content: reply });
    if (responder) {
      responder.stage("writing");
      responder.delta(reply);
      responder.done();
      return;
    }
    if (stream) return streamResponse(async (emit) => emit(reply));
    return NextResponse.json({ reply });
  }

  responder?.stage("checking_tasks");
  const snapshot = parseCoachSnapshot(body.coachSnapshot);
  responder?.stage("reading_plan");
  const context = await buildCoachContext(admin, userId, snapshot).catch(
    () => ""
  );
  // Scraped-methods retrieval (Slice 5): when the question matches
  // public looksmaxxing guides, their summaries ride along in the
  // prompt with source URLs for citation. No match → no block →
  // the Coach answers from its own capability, exactly as before.
  const methodsBlock = coachMethodsPromptBlock(
    retrieveCoachMethods(message)
  );
  // App callers get the app knowledge (screens, flows, local
  // pricing, in-app links) between the coach layer and their
  // CONTEXT — the coach answers app questions from it and
  // personal questions from CONTEXT. Non-app callers keep the
  // original coach prompt.
  const styleInstruction = coachReplyStyleInstruction(message);
  const coachSystem = isApp
    ? `${COACH_VOICE}\n\n${COACH_LAYER}\n\n${COACH_PROGRESS_RULES}\n\n${styleInstruction}${
        methodsBlock ? `\n\n${methodsBlock}` : ""
      }\n\n${appKnowledge(pricing, "coach")}${
        context ? `\n\n${context}` : ""
      }${replyLanguage ? languageDirective(replyLanguage) : ""}`.replaceAll(
        "MewMax",
        "MewMax"
      )
    : `${COACH_VOICE}\n\n${COACH_LAYER}\n\n${COACH_PROGRESS_RULES}\n\n${styleInstruction}${
        methodsBlock ? `\n\n${methodsBlock}` : ""
      }${context ? `\n\n${context}` : ""}${
        replyLanguage ? languageDirective(replyLanguage) : ""
      }`;
  const contents = [
    ...normaliseHistory(body.history),
    { role: "user", parts: [{ text: message }] },
  ];

  // Stream mode (native Coach tab): tokens reach the client as
  // they arrive instead of after the whole reply generates. The
  // assembled reply is persisted before the stream closes, exactly
  // like the JSON path; the busy fallback is not persisted either
  // way.
  if (responder) {
    responder.stage("writing");
    const reply = await streamCoachReply(
      keys,
      contents,
      coachSystem,
      (text) => responder.delta(text),
      req.signal
    );
    if (req.signal.aborted) return;
    if (reply === null) {
      responder.delta(COACH_BUSY_REPLY);
      responder.done();
      return;
    }
    await admin
      .from("chat_messages")
      .insert({ user_id: userId, role: "assistant", content: reply });
    responder.done();
    return;
  }
  if (stream) {
    return streamResponse(async (emit) => {
      const reply = await streamCoachReply(keys, contents, coachSystem, emit, req.signal);
      if (req.signal.aborted) return;
      if (reply === null) {
        emit(COACH_BUSY_REPLY);
        return;
      }
      await admin
        .from("chat_messages")
        .insert({ user_id: userId, role: "assistant", content: reply });
    });
  }

  const reply = await askCoachReply(keys, contents, coachSystem);
  if (reply) {
    await admin
      .from("chat_messages")
      .insert({ user_id: userId, role: "assistant", content: reply });
    return NextResponse.json({ reply });
  }
  return NextResponse.json({ reply: COACH_BUSY_REPLY }, { status: 200 });
}


/**
 * Max generation: free Gemini primary, cheapest Qwen3.7 Flash
 * on OpenRouter fallback (separate capped Max key, no Luna).
 * Gemini gets a tight 10s first-token budget when the fallback
 * is configured: quota, server and empty failures return from
 * the Gemini waves immediately and fall through at once, and a
 * hung Gemini path hands over at 10s instead of eating the
 * whole 25s budget. Short replies, caps and streaming shapes
 * are unchanged (1024 tokens, temperature 0.4). Qwen3.7 has no
 * ZDR endpoint, so its fallback attempt explicitly relaxes ZDR;
 * Alibaba retains 30 days with no training. Switching maxModel
 * to qwen4 in routing restores ZDR automatically.
 */
async function streamMaxReply(
  keys: string[],
  contents: { role: string; parts: { text: string }[] }[],
  system: string,
  onDelta: (text: string) => void,
  signal?: AbortSignal
): Promise<string | null> {
  const routing = await aiRoutingForLane("max");
  const fallbackReady =
    routing.enabled &&
    routing.maxFallback &&
    !openRouterKillSwitch() &&
    Boolean(openRouterJobKey("max"));
  const gemini = await streamReply(
    keys,
    contents,
    system,
    onDelta,
    signal,
    {},
    fallbackReady ? 10_000 : SUPPORT_FIRST_TOKEN_DEADLINE_MS
  );
  if (gemini !== null || !fallbackReady || signal?.aborted) return gemini;
  const model = modelChoiceForJob("max", routing);
  const messages = contents.map((c) => ({
    role: (c.role === "model" ? "assistant" : "user") as
      | "assistant"
      | "user",
    content: c.parts.map((part) => part.text).join(""),
  }));
  const stream = await openOpenRouterStream({
    job: "max",
    routing: {
      ...routing,
      requireZdr: model === "qwen37" ? false : routing.requireZdr,
    },
    system,
    messages,
    temperature: 0.4,
    maxTokens: 1024,
    timeoutMs: 30_000,
    firstTokenTimeoutMs: 4_000,
    deadline: Date.now() + 6_000,
    allowLunaFallback: false,
    signal,
  });
  if (!stream) return null;
  let full = stream.firstText;
  onDelta(stream.firstText);
  for (;;) {
    if (signal?.aborted) {
      stream.cancel();
      return full.trim() ? full : null;
    }
    const delta = await Promise.race([
      stream.nextDelta(),
      new Promise<null>((resolve) => {
        if (!signal) return;
        if (signal.aborted) resolve(null);
        else signal.addEventListener("abort", () => resolve(null), { once: true });
      }),
    ]);
    if (delta === null) break;
    full += delta;
    onDelta(delta);
  }
  return full.trim() ? full : null;
}

async function askMaxReply(
  keys: string[],
  contents: { role: string; parts: { text: string }[] }[],
  system: string
): Promise<string | null> {
  return streamMaxReply(keys, contents, system, () => {});
}

/* ------------------------------------------------------------------ */

export async function POST(req: Request) {
  const keys = supportKeys();

  let body: {
    message?: unknown;
    history?: RawHistory;
    mode?: unknown;
    language?: unknown;
    client?: unknown;
    pricing?: unknown;
    tier?: unknown;
    stream?: unknown;
    protocol?: unknown;
    coachSnapshot?: unknown;
  };
  try {
    const parsed: unknown = await req.json();
    body =
      parsed && typeof parsed === "object"
        ? (parsed as typeof body)
        : {};
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Stream mode (native Coach tab): the reply arrives as plain-text
  // chunks instead of one JSON body. Absent/false keeps the exact
  // current JSON behavior — the web widget and old app versions
  // never see a change.
  const stream = body.stream === true;
  const ndjson = stream && body.protocol === CHAT_STREAM_PROTOCOL;
  if (ndjson) {
    return ndjsonResponse(async (responder) => {
      await runPost(req, body, keys, stream, responder);
    });
  }
  return runPost(req, body, keys, stream);
}

async function runPost(
  req: Request,
  body: {
    message?: unknown;
    history?: RawHistory;
    mode?: unknown;
    language?: unknown;
    client?: unknown;
    pricing?: unknown;
    tier?: unknown;
    stream?: unknown;
    protocol?: unknown;
    coachSnapshot?: unknown;
  },
  keys: string[],
  stream: boolean,
  responder?: ChatResponder
): Promise<NextResponse | Response | void> {
  const coachOpenRouterReady =
    body.mode === "coach" &&
    !openRouterKillSwitch() &&
    Boolean(openRouterJobKey("coach") || openRouterJobKey("fallback"));
  const maxOpenRouterReady =
    body.mode !== "coach" &&
    !openRouterKillSwitch() &&
    Boolean(openRouterJobKey("max"));
  if (keys.length === 0 && !coachOpenRouterReady && !maxOpenRouterReady) {
    if (responder) {
      responder.delta(
        "Support chat is briefly unavailable. Please try again in a little while."
      );
      responder.done();
      return;
    }
    if (stream) {
      return textResponse(
        "Support chat is briefly unavailable — please try again in a little while."
      );
    }
    return NextResponse.json(
      { reply: "Support chat is briefly unavailable — please try again in a little while." },
      { status: 200 }
    );
  }

  // The app-selected reply language (whitelisted; null = English).
  const replyLanguage = sanitiseReplyLanguage(body.language);

  // Native-app callers send client: "app" + their local pricing
  // snapshot (validated; null when absent or malformed). The web
  // widget sends neither and keeps the website prompt verbatim.
  const isApp = body.client === "app";
  const pricing = isApp ? sanitisePricing(body.pricing) : null;
  // App callers also send their tier (free vs Pro) with every Max
  // request; the support prompt sells only to free users. Absent
  // or anything but exactly "pro" reads as free — the support
  // surface is the free surface, and coach mode never uses this
  // (it verifies premium server-side from the token instead).
  const tier: "free" | "pro" = body.tier === "pro" ? "pro" : "free";

  // Coach mode branches before the public per-IP cap: it is
  // authenticated and carries its own per-user DB cap instead.
  if (body.mode === "coach") {
    return handleCoach(
      req,
      body,
      keys,
      replyLanguage,
      isApp,
      pricing,
      stream,
      responder
    );
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 800) {
    if (responder) {
      responder.error("invalid_message", "Ask a question about the app (up to 800 characters).");
      return;
    }
    return NextResponse.json(
      { error: "Ask a question about the app (up to 800 characters)." },
      { status: 400 }
    );
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (overCap(ip)) {
    const reply = isApp
      ? "You've hit today's support chat limit on this connection. The Vault covers most questions, and if you're Pro, the Coach tab can help with your plan."
      : "You've hit today's support chat limit on this connection. The guides at /guides cover most questions, and the Coach in your dashboard can help with your plan.";
    if (responder) {
      responder.delta(reply);
      responder.done();
      return;
    }
    return NextResponse.json({ reply }, { status: 200 });
  }

  const contents = [
    ...normaliseHistory(body.history),
    { role: "user", parts: [{ text: message }] },
  ];

  // App callers get the app system prompt (app knowledge, local
  // pricing, in-app links). Web callers keep the website prompt.
  // Both carry the standing no-trial rule; no setting can make
  // Max quote a free trial.
  responder?.stage("checking_guide");
  const system = isApp ? buildAppSystem(pricing, tier) : SYSTEM;

  // The app-selected reply language goes LAST, after every other
  // prompt adjustment, so nothing overwrites it.
  const systemWithLanguage = replyLanguage
    ? system + languageDirective(replyLanguage)
    : system;

  // Stream mode (same shape as coach mode — the native support
  // panel streams too, so Max answers word by word there as well).
  if (stream) {
    const busy = isApp
      ? "I'm having trouble answering right now. Try again in a moment. Meanwhile the Vault covers most how-to questions."
      : "I'm having trouble answering right now. Try again in a moment. Meanwhile /guides covers most how-to questions.";
    if (responder) {
      responder.stage("writing");
      const reply = await streamMaxReply(
        keys,
        contents,
        systemWithLanguage,
        (text) => responder.delta(text),
        req.signal
      );
      if (req.signal.aborted) return;
      if (reply === null) responder.delta(busy);
      responder.done();
      return;
    }
    return streamResponse(async (emit) => {
      const reply = await streamMaxReply(
        keys,
        contents,
        systemWithLanguage,
        emit,
        req.signal
      );
      if (reply === null && !req.signal.aborted) emit(busy);
    });
  }

  const reply = await askMaxReply(keys, contents, systemWithLanguage);
  if (reply) return NextResponse.json({ reply });
  return NextResponse.json(
    {
      reply: isApp
        ? "I'm having trouble answering right now — try again in a moment. Meanwhile the Vault covers most how-to questions."
        : "I'm having trouble answering right now — try again in a moment. Meanwhile /guides covers most how-to questions.",
    },
    { status: 200 }
  );
}
