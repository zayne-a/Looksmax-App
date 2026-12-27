import type { Metadata } from "next";
import Link from "next/link";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "FAQ: MewMax PSL, meal scanning, coach, pricing and privacy",
  description:
    "Detailed MewMax answers: the PSL score out of 8, Potential, AI meal scanning and macros, the personalised coach and daily routine, community, Pro pricing and billing, privacy, 28 languages and creator earning.",
  alternates: { canonical: "/faq" },
  openGraph: {
    title: "MewMax FAQ",
    description:
      "PSL, meal scanning, coach, routine, community, pricing, privacy, languages and creators, answered plainly.",
    url: "/faq",
    type: "website",
  },
};

type Faq = { q: string; a: string };
type Section = {
  id: string;
  title: string;
  intro: string;
  links: [string, string][];
  faqs: Faq[];
};

const SECTIONS: Section[] = [
  {
    id: "psl",
    title: "PSL score and face scan",
    intro:
      "What the number means, what Potential means, and how to get a scan you can honestly compare with the next one.",
    links: [
      ["How the scan works", "/how-the-scan-works"],
      ["Learn the PSL scale", "/learn/psl-scale"],
      ["Face structure", "/learn/facial-harmony"],
    ],
    faqs: [
      {
        q: "What is MewMax?",
        a: "MewMax is one app with two scans. The face scan gives an AI PSL score out of 8, a Potential score and the reasons behind them. The food scan tracks calories and macros from a meal photo, label or barcode. One AI coach joins both into a fresh daily routine, so the food you eat serves the face you are building instead of living in a separate calorie app.",
      },
      {
        q: "What does the PSL score mean?",
        a: "PSL is the looksmaxxing community scale, and MewMax scores it out of 8, never out of 10. Every point is earned: there is no flattering floor and no inflated ceiling. Structure, harmony, leanness, skin, eyes and hair are read together from guided front and side photos. Elite bands stay rare because every part has to be strong at once. The score is an AI estimate of how a face reads in a photo, not a verdict on a person.",
      },
      {
        q: "Is the free PSL score real, or weakened to sell Pro?",
        a: "The free score is the true score and is never deliberately weakened. Pro does not buy a higher number. Pro unlocks the depth behind the number: region breakdowns, your strongest asset, your biggest fixable lever, full meal tracking, the coach, your daily routine and scan history.",
      },
      {
        q: "What is Potential?",
        a: "Potential is where your face could realistically read after consistent work on the fixable gaps: leanness, skin, hair, sleep, posture and presentation. It rises naturally from your actual levers rather than from a fake minimum, so a low score can honestly stay below 6 and a strong score sits near the top of the scale. Potential is a work list with a number attached, not a promise and not a guarantee.",
      },
      {
        q: "Why front and side photos?",
        a: "The front view shows width, spacing and harmony: cheekbones against jaw, eye spacing, thirds and symmetry. The side view shows projection: chin, lips, nose and jaw depth. Each view hides what the other reveals, so MewMax reads both together. Guided positioning matters just as much, because camera distance stretches the nose and shrinks the jaw, and tilt fakes canthal tilt and jaw definition.",
      },
      {
        q: "How do I get the most accurate scan?",
        a: "Use even, daylight-like light, hold the phone level at a sensible distance, keep a neutral expression and move hair off your forehead and jaw. Remove glasses glare where you can. Blur, darkness, heavy shadow and strong expression all reduce what can be read. The app warns where it can and still scores a found face, because an imperfect photo should give an honest imperfect read rather than a rejection. For a baseline you trust, retake in good light.",
      },
      {
        q: "Why did my score change on a rescan?",
        a: "Small movement is normal because light, angle, expression, facial fat, skin and sleep all change how a face reads. Guided positioning removes most capture noise, so rescans in the same conditions can be compared honestly. Judge the trend across rescans and the reasons given, not one decimal on one day. If a scan cannot complete, the app says so and asks you to retry rather than inventing a number.",
      },
      {
        q: "Can MewMax tell me exactly how attractive I am?",
        a: "No, and any app claiming that is selling certainty it does not have. A scan reads a face in a photo. Expression, charisma, voice, height, style in motion and familiarity shape real-world attraction and none of them fit in a number. MewMax is aesthetic guidance, not medical advice. It does not diagnose and never recommends surgery or prescription treatment.",
      },
    ],
  },
  {
    id: "meals",
    title: "Meal scanning and macros",
    intro:
      "How food scanning works, why portions stay editable, and how meals connect to tomorrow's face.",
    links: [
      ["How AI meal scanning works", "/blog/how-ai-meal-scanning-works"],
      ["Toolbox and calculators", "/calculators"],
      ["Debloat guide", "/guides"],
    ],
    faqs: [
      {
        q: "How does AI meal scanning work?",
        a: "Snap the plate. Advanced AI identifies the foods, estimates the visible portion of each item in grams, then shows calories, protein, carbs, fat and fibre with a confidence range. You check the draft, correct any portion, and save. Label scanning, barcode scanning and manual search are there for packaged food and anything the camera cannot judge.",
      },
      {
        q: "Are the calories and macros exact?",
        a: "No photo can weigh the oil in the pan or measure an avocado to the gram, so MewMax shows a likely range and portion confidence instead of pretending. The displayed calories and macros always reconcile with each other, portions stay editable before saving, and countable anchors such as eggs or slices of bread keep estimates grounded. Correct the grams and the totals update before the meal is saved.",
      },
      {
        q: "What is the debloat check?",
        a: "The debloat check reads your logged day, including sodium, protein, fibre, water and how late you ate, and explains what it means for tomorrow's face. It sells the benefit, a tighter jaw tomorrow, rather than lecturing you about a nutrient. It is guidance from your real logs, never a fake debloat score invented for the screen.",
      },
      {
        q: "Where do old meals go?",
        a: "Today's meals feed the Home card and today's routine. Older meals belong in History, with the date, day totals and the meal photo where one was saved. The coach reads your meal summaries too, so protein gaps, late eating and high-sodium days shape tomorrow's routine instead of being forgotten at midnight.",
      },
      {
        q: "Do I need a separate calorie app as well?",
        a: "That is the point of MewMax Pro: face scan and meal tracking in one subscription instead of paying for two apps. Your protein target, calorie budget and debloat check sit inside the same plan as your PSL levers, and one meal log updates Home, Routine, Analytics and the coach together.",
      },
    ],
  },
  {
    id: "coach",
    title: "AI coach and daily routine",
    intro:
      "One coach that knows your scan, your answers, your meals and your progress, and builds today fresh.",
    links: [
      ["How the AI Coach works", "/blog/how-ai-coach-works"],
      ["Guides and protocols", "/guides"],
      ["Learn PSL", "/learn"],
      ["The Vault glossary", "/vault"],
    ],
    faqs: [
      {
        q: "What does the coach actually know about me?",
        a: "Everything the system knows: your scan and its reasons, your quiz answers, your logged meals and macros, sodium, protein and water, your routine adherence, your check-ins and your conversation with the coach. The free review names your real weakest fixable cause and strongest asset from your own scan. It is not the same prefilled text shown to everybody.",
      },
      {
        q: "What happens after I buy Pro?",
        a: "Coach asks a detailed grouped intake covering your goal, skin, hair, body, current products, allergies, medications, food, budget, training, injuries, sleep, schedule, style, barriers and notification preference. Your scan and quiz answers are prefilled where possible. Coach then shows a final audit for you to confirm or edit before building your first personal plan in the background. You can leave the app freely. You will get a notification when your plan is ready.",
      },
      {
        q: "How does Coach design my plan?",
        a: "Coach uses your scan, confirmed intake, product shelf audit, meals, ticks, sleep, skin reaction, schedule and progress. Stable anchors stay in place. Rotating tasks adapt to your real day, and Routine explains why today changed. Allergies, medications, injuries, budget and things you said you do not want are treated as limits, not ignored for a generic template.",
      },
      {
        q: "What does Coach remember?",
        a: "Personal Coach remembers you, with editable records you control. Your answers live in Your Coach Profile inside Coach. The same record is visible to you and Coach, with updated time and change history. There are no hidden profile facts.",
      },
      {
        q: "Can I edit or delete my Coach answers?",
        a: "Yes. Edit answers anytime in Your Coach Profile. Coach context updates immediately and Coach audits the change. Your plan or meals change only through a clear rebuild or the next daily build, never silently. Sensitive answers can be deleted.",
      },
      {
        q: "Is the Pro plan personalised or a template?",
        a: "After the detailed intake and your confirmed Coach audit, Coach designs your plan from your scan, products, allergies, medications, food, budget, training, injuries, sleep, schedule, meals and adherence. Two different people get two different plans. Edits update Coach context immediately, then plan changes happen through a clear rebuild or the next daily build.",
      },
      {
        q: "Is the daily routine pregenerated for the week?",
        a: "No. The routine is built fresh today, on first open, from your latest scan, meals, adherence, check-in and anything you told the coach. Future days are not fixed in advance; they are built fresh that morning. Change an input and today regenerates around the change.",
      },
      {
        q: "Can I change my routine by talking to the coach?",
        a: "Yes. Tell the coach your constraints and progress in plain words: no gym, ten minutes only, vegetarian, a sore knee, too hard, skin cleared, weight lost, a new wake time. The coach redesigns the routine, saves the steer, and reports which tasks were added and which were removed by name. Questions still get answers; instructions change the day.",
      },
      {
        q: "What can the free coach review show me?",
        a: "The free review quotes the real cause from your scan: your weakest fixable lever, your strongest asset, the gap between your PSL and your Potential, and what your logged meals mean for debloat. Locked detail stays locked without leaking scores or task titles under a blur. Pro unlocks the full breakdown and the plan built from it.",
      },
    ],
  },
  {
    id: "community",
    title: "Community and challenges",
    intro:
      "Challenges and people on the same climb, without invented participant counts.",
    links: [
      ["Guides", "/guides"],
      ["Blog", "/blog"],
      ["Creators", "/#creators"],
    ],
    faqs: [
      {
        q: "What is the MewMax community?",
        a: "The community is where members run challenges together, starting with the 7-day debloat challenge on Home, and share the climb instead of doing it alone. Joining a challenge is real: tap to join and the app tracks your day one to seven from your own logs and check-ins.",
      },
      {
        q: "Are participant counts and ranks real?",
        a: "MewMax does not invent social proof. Where a real count or rank exists, it is shown. Where the backend has no honest number yet, no number is shown at all. Fake participant counts and fake ranks are exactly the kind of seeded data MewMax refuses to ship.",
      },
      {
        q: "Do I have to post my face to take part?",
        a: "No. Challenges run on your logs, check-ins and routine completion. Sharing progress is your choice, and your scan photos are used only to create your result. They are not sold and not used to train models.",
      },
    ],
  },
  {
    id: "pricing",
    title: "Pricing, Pro and billing",
    intro:
      "What Pro costs, what it unlocks, and how store billing, cancellation and restore work, stated honestly.",
    links: [
      ["Get the app", "/#app"],
      ["Terms", "/terms"],
      ["Contact", "/contact"],
    ],
    faqs: [
      {
        q: "What does MewMax Pro cost?",
        a: "The standard price is $29.99 per year for both scans in one app, with monthly at $4.99 and weekly options in the app. Pricing is localised by country, so India and lower-income regions pay local prices rather than the US price. The exact price, currency and period are always shown on the paywall and confirmed by your store before any charge. The store price you confirm is the price you pay.",
      },
      {
        q: "What does Pro unlock?",
        a: "Pro unlocks the full face analysis behind your score, region breakdowns, detailed Coach intake, product shelf audit, AI meal tracking, one personal plan each day, protocols and scan history. Personal Coach remembers you, with editable records you control in Your Coach Profile. The free PSL score stays true either way; Pro buys depth and the daily system, never a higher number.",
      },
      {
        q: "How does billing work?",
        a: "Subscriptions are billed through your Apple ID on iOS or your Google Play account on Android, and Pro belongs to that store account. Nothing is charged without the store confirmation screen showing the price and period first. There is no free trial. The free start is your true PSL score, Potential and Coach review, and exact local Pro pricing shows in the app.",
      },
      {
        q: "How do I cancel?",
        a: "Cancel anytime in your store subscriptions: App Store settings on iOS or Google Play subscriptions on Android. Cancelling stops the next renewal; Pro stays active until the end of the period you already paid for. Deleting the app does not cancel a subscription, so cancel in the store first.",
      },
      {
        q: "How do I restore Pro on a new phone?",
        a: "Install MewMax, sign in to the same Apple ID or Google Play account you bought with, and tap Restore Purchases. Pro is restored from your store account, so there is no MewMax password to remember for billing. If restore fails, check you are on the buying account first, then contact support with your store receipt.",
      },
      {
        q: "Can I get a refund?",
        a: "Refunds for store subscriptions are decided by Apple or Google under their policies, because they process the payment. Request the refund through your store purchase history. If something in MewMax itself is broken, contact support as well so the fault gets fixed, not just refunded.",
      },
      {
        q: "Is there a cheaper way to try Pro?",
        a: "Weekly and monthly plans exist for a shorter commitment, and the yearly plan is the cheapest per week. Coupon codes, when offered, apply to monthly and yearly plans. MewMax would rather show one honest price than a spin wheel, a fake countdown or a forever discount that was never real.",
      },
    ],
  },
  {
    id: "privacy",
    title: "Privacy and your photos",
    intro:
      "What happens to scan photos, what is stored, and the controls you keep.",
    links: [
      ["Privacy policy", "/privacy"],
      ["Terms", "/terms"],
      ["Contact", "/contact"],
    ],
    faqs: [
      {
        q: "Do my photos leave my phone?",
        a: "Advanced AI reads structure, skin and proportions from your scan photos, so the photos are processed to create your result. Your photos are used only to create your result, are not sold, and are not used to train models. MewMax will not claim the AI runs offline when it does not; calm, truthful wording is the policy.",
      },
      {
        q: "What data does MewMax store?",
        a: "Scores and measurements, plans, daily logs, check-ins, meal summaries and coach conversations, so your journey is there when you return. Progress photos you choose to save stay under your control in the app. Data is never sold, and no advertising profiles are built from it.",
      },
      {
        q: "Is my data used to train AI models?",
        a: "No. Scan photos are not used to train models and are not sold. Training faces, where MewMax improves its own systems, come only from lawful, consented adult sources, never from your scans and never from minors.",
      },
      {
        q: "How do I delete my data?",
        a: "Request deletion of your account and its data at any time through the contact page. Signing out by itself deletes nothing. Data is kept only while your account exists or as required by law, and the privacy page states the detail in plain language.",
      },
      {
        q: "Who is MewMax for?",
        a: "MewMax is built for adults. Scan photos of minors must never be used for training or marketing, and the app is aesthetic guidance only, not medical advice, diagnosis or treatment.",
      },
      {
        q: "How do I contact MewMax support?",
        a: "Email mewmaxapp@gmail.com for support, privacy requests, account deletion, billing help or creator programme questions. Write from the email on your account where possible so ownership can be verified before anything is changed or deleted. Subscription cancellation itself happens in your App Store or Google Play settings.",
      },
    ],
  },
  {
    id: "languages",
    title: "Languages",
    intro: "Your score, your plan and your coach, in your own language.",
    links: [
      ["Learn PSL", "/learn"],
      ["Blog", "/blog"],
      ["Guides", "/guides"],
    ],
    faqs: [
      {
        q: "How many languages is MewMax available in?",
        a: "MewMax is available in 28 languages. Pick yours in Settings and the app, your plan and the coach replies follow your selected language. The hero promise is simple: your face, your food and your ascent, in your own language.",
      },
      {
        q: "Does the coach reply in my language?",
        a: "Yes. The coach reads your scan, meals and routine in context and replies in the language you selected, including when you steer your routine by conversation. Tell it your constraints in your own words and the routine changes around them.",
      },
    ],
  },
  {
    id: "creators",
    title: "Creators and earning",
    intro:
      "How creators earn with MewMax, what is verified, and what is never promised.",
    links: [
      ["Creator programme", "/#creators"],
      ["Creator templates", "/creator"],
      ["Creator portal", "/portal"],
    ],
    faqs: [
      {
        q: "Can creators earn with MewMax?",
        a: "Yes. Creators post MewMax content using the free templates, submit through the creator portal, and earn after verified views under the programme terms. Exact rates, view thresholds and payout rules live in the portal, because they can change and the portal is the source of truth.",
      },
      {
        q: "Do I have to pay to apply as a creator?",
        a: "Never. Applying is free and the templates are free. Anyone asking you to pay to join the MewMax creator programme is not MewMax. Report it through the contact page.",
      },
      {
        q: "Is creator income guaranteed?",
        a: "No. Earnings depend on verified views and the current programme terms, and MewMax does not publish invented creator incomes or fake payout screenshots. Make content people actually watch, submit it properly, and the portal shows what your verified views earned.",
      },
      {
        q: "What content works best?",
        a: "Real scans, real meal scans and honest progress: the score reveal, the Potential gap, the debloat challenge, a week of routine change. The Ascend countdown and ratings templates exist so your videos look like the format viewers already recognise, with your real numbers on screen.",
      },
    ],
  },
];

const ALL_FAQS = SECTIONS.flatMap((s) => s.faqs);

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        "@id": `${SITE_URL}/faq#faq`,
        url: `${SITE_URL}/faq`,
        name: "MewMax FAQ",
        mainEntity: ALL_FAQS.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "MewMax", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "FAQ", item: `${SITE_URL}/faq` },
        ],
      },
    ],
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-14 sm:px-8 lg:py-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-gold">
        Frequently asked questions
      </p>
      <h1 className="font-display mt-4 text-5xl font-extrabold leading-[.95] tracking-tight text-bone sm:text-6xl">
        Every question. <span className="text-gold">Answered plainly.</span>
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
        The PSL score, meal scanning, the coach, your daily routine,
        community, pricing, privacy, languages and creator earning. No fake
        numbers, no invented proof, no billing surprises.
      </p>

      <nav aria-label="FAQ sections" className="mt-8 flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <a
            key={s.id}
            href={`#${s.id}`}
            className="rounded-full border border-white/12 px-4 py-2 text-sm font-bold text-muted transition hover:border-gold/40 hover:text-gold-soft"
          >
            {s.title}
          </a>
        ))}
      </nav>

      {SECTIONS.map((section) => (
        <section key={section.id} id={section.id} className="mt-16 scroll-mt-24">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-bone">
            {section.title}
          </h2>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted">{section.intro}</p>
          <div className="mt-6 divide-y divide-white/10 rounded-3xl border border-white/10 bg-ink-2 px-6">
            {section.faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="cursor-pointer list-none text-base font-bold text-bone marker:hidden [&::-webkit-details-marker]:hidden">
                  <span className="flex items-start justify-between gap-4">
                    {f.q}
                    <span aria-hidden="true" className="mt-0.5 shrink-0 text-gold transition group-open:rotate-45">
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 max-w-3xl leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold">
            {section.links.map(([label, href]) => (
              <Link key={href + label} href={href} className="text-gold transition hover:text-gold-soft">
                {label} →
              </Link>
            ))}
          </p>
        </section>
      ))}

      <aside className="mt-16 rounded-3xl border border-gold/25 bg-ink-2 p-7 text-center sm:p-10">
        <h2 className="font-display text-3xl font-extrabold text-bone">
          Scan your face. Scan your food. Ascend daily.
        </h2>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted">
          Still deciding? Read how the scan works, learn the scale, or ask
          support directly. The free score is true either way.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/#app" className="btn-gold rounded-full px-7 py-3 text-sm font-extrabold">
            Get the app
          </Link>
          <Link
            href="/how-the-scan-works"
            className="rounded-full border border-white/15 px-7 py-3 text-sm font-bold text-bone transition hover:border-gold/40"
          >
            How the scan works
          </Link>
          <a
            href="mailto:mewmaxapp@gmail.com"
            className="rounded-full border border-white/15 px-7 py-3 text-sm font-bold text-bone transition hover:border-gold/40"
          >
            mewmaxapp@gmail.com
          </a>
        </div>
      </aside>
    </div>
  );
}
