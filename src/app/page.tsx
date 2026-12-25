import Link from "next/link";
import Image from "next/image";
import { IMAGES } from "@/lib/images";
import { getAppSettings } from "@/lib/settings";
import { RevealLite as Reveal } from "@/components/RevealLite";
import FeatureRanking from "@/components/FeatureRanking";

export const instant = false;


export default async function Home() {
  const { trial_days: trialDays } = await getAppSettings();
  return (
    <div className="bg-ink text-bone">
      <section className="mx-auto max-w-6xl px-5 pb-28 pt-16 sm:px-8 lg:pb-28 lg:pt-24">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-gold">MewMax · AI PSL score out of 8</p>
            <h1 className="font-display mt-5 text-5xl font-semibold leading-[1.04] tracking-tight sm:text-6xl">
              Your AI PSL score, your Potential, your plan to ascend.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
              MewMax is an AI looksmax coach in your pocket. A specialised AI face analysis reads your front and side photos, gives you an honest PSL score out of 8 with your Potential beside it, then your coach builds your daily plan around your weakest signals, so you know exactly what to do today, when to do it, and why it targets your scan. No guessing, no random tips.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/#app" className="btn-gold inline-flex justify-center rounded-full px-7 py-3.5 text-[15px] font-bold">Get the app</Link>
              <Link href="/how-the-scan-works" className="btn-ghost inline-flex justify-center rounded-full px-7 py-3.5 text-[15px] font-bold">How the scan works</Link>
            </div>
            <p className="mt-5 text-sm text-muted">Your AI PSL score and Potential are free in the app. No card needed to see them. <Link href="/learn/psl-scale" className="font-semibold text-gold underline-offset-4 hover:underline">Learn the scale</Link></p>
          </div>
          <figure>
            <div className="relative overflow-hidden rounded-[2rem]">
              <div className="relative aspect-[4/5]">
                <Image src={IMAGES.hero} alt="A face in soft light, the kind of neutral photo MewMax is designed to read" fill priority className="object-cover" sizes="(max-width:1024px) 90vw, 540px" />
              </div>
            </div>
            <figcaption className="mt-4 text-sm leading-relaxed text-muted">
              A neutral photo, front and side, in even light. That is all the scan asks for.
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="how-it-works" className="border-y border-white/10 bg-ink-2">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="max-w-2xl">
            <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Specialised AI analysis, one honest number.</h2>
            <p className="mt-5 leading-relaxed text-muted">
              This is not a generic beauty filter. The MewMax AI analysis system reads your face the looksmax way: bone, harmony, leanness, skin, eyes and hair together, front and side, then turns it into one score you can act on.
            </p>
          </div>
          <div className="mt-14 grid gap-12 md:grid-cols-2">
            <article>
              <h3 className="font-display text-2xl font-semibold">Bone and harmony</h3>
              <p className="mt-4 leading-relaxed text-muted">
                The AI analysis reads your jaw, cheekbones, brow, eyes, nose, lips and chin, and how they fit together: proportions, thirds, taper and harmony, from the front and the side.
              </p>
              <ul className="mt-6 space-y-2.5 text-[15px] text-bone/90">
                {["Bone mass and jaw shape", "Facial harmony and thirds", "Eye spacing and proportions"].map((i) => (
                  <li key={i} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{i}</li>
                ))}
              </ul>
            </article>
            <article>
              <h3 className="font-display text-2xl font-semibold">Leanness, skin, eyes and hair</h3>
              <p className="mt-4 leading-relaxed text-muted">
                Fat can imitate bone width. Skin and hair change how structure reads. So the AI analysis weighs leanness, skin, eye area, hair framing and visible definition alongside your bone, the way a trained eye would.
              </p>
              <ul className="mt-6 space-y-2.5 text-[15px] text-bone/90">
                {["Leanness and visible definition", "Skin texture, redness and under-eye", "Hair framing and the side profile"].map((i) => (
                  <li key={i} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{i}</li>
                ))}
              </ul>
            </article>
          </div>
          <p className="mt-14 max-w-2xl leading-relaxed text-muted">
            Together they make one PSL score out of 8, with a Potential beside it for what consistent work could unlock. <Link className="font-semibold text-gold underline-offset-4 hover:underline" href="/learn/psl-scale">What the numbers mean</Link>, in plain language.
          </p>
        </div>
      </section>


      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <Reveal y={12}>
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-gold">The AI analysis</p>
            <h2 className="font-display mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Every region read. Your biggest lever named.</h2>
            <p className="mt-5 leading-relaxed text-muted">The headline score is only the start. Pro unlocks the full AI breakdown, region by region, so you know exactly what is carrying your face and what is holding it back.</p>
          </div>
          <div className="mt-12 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {[["Jaw and chin","Width, taper, definition and side projection."],["Cheekbones","Height, width and how they balance the jaw."],["Eyes and brow","Eye area, spacing, tilt, brow and under-eye."],["Harmony","Thirds, symmetry, ratios and overall balance."],["Skin and leanness","Clarity, texture, facial fat and visible definition."],["Hair and framing","Hairline, density and how hair frames the face."]].map(([t,d])=>(
              <article key={t} className="border-t border-white/15 pt-5"><h3 className="font-display text-xl font-semibold">{t}</h3><p className="mt-2 text-[15px] leading-relaxed text-muted">{d}</p></article>))}
          </div>
          <p className="mt-12 max-w-2xl leading-relaxed text-muted">Then the summary says it plainly: your <strong className="text-bone">strongest features</strong>, your <strong className="text-bone">biggest lever</strong> for improvement, and what to work on before your next scan. No vague compliments. A work list with a number attached.</p>
          <p className="mt-6 text-[15px] text-muted">Your score and Potential are free. The breakdown behind them is Pro. <Link href="/#app" className="font-semibold text-gold underline-offset-4 hover:underline">See what Pro unlocks</Link></p>
        </Reveal>
      </section>

      <section className="border-y border-white/10 bg-ink-2">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
          <Reveal y={12}>
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-gold">Feature ranking</p>
              <h2 className="font-display mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">What moves your PSL, ranked.</h2>
              <p className="mt-5 leading-relaxed text-muted">Every feature the specialised AI reads, why it matters, and the lever your protocols pull to max it.</p>
            </div>
            <div className="mt-12"><FeatureRanking /></div>
            <p className="mt-8 text-[15px] text-muted">Curious where your face stands? <Link href="/#app" className="font-semibold text-gold underline-offset-4 hover:underline">Get your free AI PSL score in the app</Link></p>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <Reveal y={12}>
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">What MewMax is</h2>
              <p className="mt-5 leading-relaxed text-muted">A calm, honest way to work on your appearance. Scan once to see where you stand. Follow a routine built from your weakest signals. Rescan to prove what changed. No flattery, no cruelty, no guesswork dressed as science.</p>
              <div className="mt-10 space-y-8">
                {[["Protocols made for your face","Know exactly what to do today. Your plan is built from your scan, your quiz answers and your weakest signals: skin in the morning, style, diet, exercise, then sleep at night, in clock order, each task explaining why it is there for you. No guessing, no random tips."],
                  ["Your AI coach","Pro coach knows your scan, plan, streak and progress. It audits your day at night and adjusts tomorrow from what actually happened, answers your questions, and rebuilds your tasks when a rescan shows real change."],
                  ["Max, whenever you need help","Max is the support guide inside the app: how features work, what is free, what Pro unlocks, and where to tap next."],
                  ["Progress you can prove","Rescan as you work. Your journey, streak, milestones and scan history show whether the number is actually moving, not just whether you feel better."],
                  ["The community","Forum, knowledge and products inside the app, for people doing the same work. Reads stay free; the detailed tools are Pro."]].map(([t,d])=>(
                  <article key={t}><h3 className="font-display text-2xl font-semibold">{t}</h3><p className="mt-2 max-w-md leading-relaxed text-muted">{d}</p></article>))}
              </div>
            </div>
            <div className="mx-auto w-full max-w-[320px]" aria-label="Illustration of the MewMax app home screen">
              <div className="rounded-[2.4rem] border border-white/15 bg-ink-2 p-3 shadow-2xl">
                <div className="overflow-hidden rounded-[1.9rem] bg-ink">
                  <div className="relative aspect-[4/3]"><Image src={IMAGES.hero} alt="" fill className="object-cover" sizes="320px" /></div>
                  <div className="p-5">
                    <p className="text-xs font-semibold text-gold">Latest scan</p>
                    <div className="mt-3 flex items-end justify-between">
                      <div><p className="text-xs text-muted">PSL</p><p className="font-display text-4xl font-semibold">—<span className="text-base text-muted"> / 8</span></p></div>
                      <div className="text-right"><p className="text-xs text-muted">Potential</p><p className="font-display text-4xl font-semibold text-gold">—</p></div>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-muted">Your numbers appear here after your first scan. We do not invent example scores.</p>
                    <div className="mt-5 space-y-2.5 text-sm">
                      {["Morning skin routine","Hair and grooming","Evening training"].map(t=>(<p key={t} className="flex items-center gap-3 rounded-xl bg-ink-3 px-4 py-3"><span className="h-4 w-4 rounded-full border border-gold/60" />{t}</p>))}
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-center text-sm text-muted">The app home: score, Potential and today&rsquo;s routine.</p>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="border-y border-white/10 bg-ink-2">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-8">
          <Reveal y={12}>
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-xl">
                <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Guides, toolbox and calculators</h2>
                <p className="mt-3 leading-relaxed text-muted">The full looksmax library stays free to read: guides, the glossary in the footer, and calculators for the numbers behind the terms. No account needed to learn.</p>
              </div>
              <div className="flex gap-3">
                <Link href="/guides" className="btn-ghost rounded-full px-6 py-3 text-sm font-bold">Guides</Link>
                <Link href="/calculators" className="btn-ghost rounded-full px-6 py-3 text-sm font-bold">Toolbox</Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="max-w-2xl">
          <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Made for creators, too.</h2>
          <p className="mt-5 leading-relaxed text-muted">Share your score card, your countdown and your progress with the free MewMax templates. The creator hub and portal keep your links and submissions in one place.</p>
        </div>
        <ol className="mt-12 grid gap-10 md:grid-cols-3">
          {[["1","Scan in the app","Get your score and Potential, free to see."],["2","Make your card","Use the ratings and countdown templates in MewMax black and mint."],["3","Post and track","Share it, then follow your creator work in the portal."]].map(([n,t,d])=>(
            <li key={n} className="border-t border-white/15 pt-6">
              <p className="font-display text-lg font-semibold text-gold">{n}</p>
              <h3 className="font-display mt-2 text-2xl font-semibold">{t}</h3>
              <p className="mt-2 leading-relaxed text-muted">{d}</p>
            </li>))}
        </ol>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href="/creator" className="btn-ghost rounded-full px-6 py-3 text-sm font-bold">Creator templates</Link>
          <Link href="/portal" className="btn-ghost rounded-full px-6 py-3 text-sm font-bold">Creator portal</Link>
        </div>
      </section>

      <section id="app" className="mx-auto max-w-3xl px-5 py-20 text-center sm:px-8 lg:py-28">
        <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">Start with your AI PSL score.</h2>
        <p className="mx-auto mt-6 max-w-xl leading-relaxed text-muted">
          Start free: guided front and side photos, your AI PSL score and Potential. Then Pro answers the question the free score creates: why that number, what is holding it back, and exactly what to do each day to move it.
        </p>
        <div className="mx-auto mt-12 grid max-w-3xl gap-10 text-left sm:grid-cols-2">
          <article className="border-t border-white/15 pt-6">
            <h3 className="font-display text-2xl font-semibold">Free</h3>
            <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-muted">
              {["AI PSL score out of 8 and your Potential","Week one of your personalised routine, in full","Guides, glossary, toolbox and calculators","Max support and your scan history"].map(i=>(<li key={i} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{i}</li>))}
            </ul>
          </article>
          <article className="border-t border-gold/50 pt-6">
            <h3 className="font-display text-2xl font-semibold">Pro · $1.99 a week</h3>
            <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-muted">
              {["Full AI region breakdown: jaw, cheekbones, eyes, skin, hair, leanness, harmony","Strengths, biggest lever and summary","AI coach that knows your scan and audits your day","A daily personalised plan for every week: what to do today, when, and why, rebuilt as you progress","Community in full"].map(i=>(<li key={i} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{i}</li>))}
            </ul>
            <p className="mt-4 text-sm text-muted">Monthly $4.99, yearly $29.99 in the app (about $0.58 a week on yearly), with local pricing shown there{trialDays > 0 ? ` and a ${trialDays}-day trial on Monthly and Yearly` : ""}.</p>
          </article>
        </div>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/learn/psl-score" className="btn-gold rounded-full px-8 py-3.5 text-[15px] font-bold">What your score means</Link>
          <Link href="/guides" className="btn-ghost rounded-full px-8 py-3.5 text-[15px] font-bold">Read the guides</Link>
        </div>
      </section>

    </div>
  );
}
