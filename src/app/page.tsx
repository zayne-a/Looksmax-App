import Link from "next/link";
import Image from "next/image";
import { IMAGES } from "@/lib/images";
import { getAppSettings } from "@/lib/settings";
import { Reveal } from "@/components/motion";

export const instant = false;


export default async function Home() {
  const { trial_days: trialDays } = await getAppSettings();
  return (
    <div className="bg-ink text-bone">
      <section className="mx-auto max-w-6xl px-5 pb-20 pt-16 sm:px-8 lg:pb-28 lg:pt-24">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-gold">MewMax · a face score out of 8</p>
            <h1 className="font-display mt-5 text-5xl font-semibold leading-[1.04] tracking-tight sm:text-6xl">
              See your face clearly, then improve it daily.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted">
              MewMax measures your bone structure and harmony, reads the softer things geometry misses, like leanness, skin and hair, and turns the result into one honest score and a routine you can actually follow.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/#app" className="btn-gold inline-flex justify-center rounded-full px-7 py-3.5 text-[15px] font-bold">Get the app</Link>
              <Link href="/how-the-scan-works" className="btn-ghost inline-flex justify-center rounded-full px-7 py-3.5 text-[15px] font-bold">How the scan works</Link>
            </div>
            <p className="mt-5 text-sm text-muted">Your overall score is free in the app. No card needed to see it.</p>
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
            <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">Two kinds of reading, one number.</h2>
            <p className="mt-5 leading-relaxed text-muted">
              Some of a face can be measured. Some of it has to be judged. MewMax keeps those jobs separate, so neither one can run away with your score.
            </p>
          </div>
          <div className="mt-14 grid gap-12 md:grid-cols-2">
            <article>
              <h3 className="font-display text-2xl font-semibold">Structure, measured</h3>
              <p className="mt-4 leading-relaxed text-muted">
                Landmarks map your jaw, cheekbones, brow, eyes, nose, lips and chin. Ratios, thirds, taper and harmony come from those points. The same face in the same position gives the same structure read, every time.
              </p>
              <ul className="mt-6 space-y-2.5 text-[15px] text-bone/90">
                {["Bone mass and jaw shape", "Facial harmony and thirds", "Eye spacing and geometry"].map((i) => (
                  <li key={i} className="flex gap-3"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{i}</li>
                ))}
              </ul>
            </article>
            <article>
              <h3 className="font-display text-2xl font-semibold">Soft tissue, judged carefully</h3>
              <p className="mt-4 leading-relaxed text-muted">
                Fat can imitate bone width. Skin and hair change how structure reads. So leanness, skin, eye area and hair framing are judged with assistance, inside a capped slice of the score. It can move the number where it should, and nowhere else.
              </p>
              <ul className="mt-6 space-y-2.5 text-[15px] text-bone/90">
                {["Leanness and visible definition", "Skin clarity and texture", "Hair framing and the side profile"].map((i) => (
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
          <div className="grid items-center gap-14 lg:grid-cols-2">
            <div>
              <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">What MewMax is</h2>
              <p className="mt-5 leading-relaxed text-muted">A calm, honest way to work on your appearance. Scan once to see where you stand. Follow a routine built from your weakest signals. Rescan to prove what changed. No flattery, no cruelty, no guesswork dressed as science.</p>
              <div className="mt-10 space-y-8">
                {[["The routine","Skin, hair, food, training and sleep, laid out across the day in clock order. Small tasks you can finish, not a poster of advice."],
                  ["The coach","A coach that remembers your scan, your plan and your streak, reviews your day at night, and builds tomorrow from what actually happened."],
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
                <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Guides and a free toolbox</h2>
                <p className="mt-3 leading-relaxed text-muted">Plain guides to skin, hair, training and presentation, plus free calculators. No account needed to read and learn.</p>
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
        <h2 className="font-display text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">Start with one honest number.</h2>
        <p className="mx-auto mt-6 max-w-xl leading-relaxed text-muted">
          The app is where scanning happens. Guided front and side photos, your free score and Potential, then a routine built from what needs work. Pro is $1.99 a week{trialDays > 0 ? `, with a ${trialDays}-day trial on Monthly and Yearly` : ", with no trial and no lock-in"}.
        </p>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/learn/psl-score" className="btn-gold rounded-full px-8 py-3.5 text-[15px] font-bold">What your score means</Link>
          <Link href="/guides" className="btn-ghost rounded-full px-8 py-3.5 text-[15px] font-bold">Read the guides</Link>
        </div>
      </section>

    </div>
  );
}
