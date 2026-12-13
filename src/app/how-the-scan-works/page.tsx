import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How the MewMax scan works | PSL out of 8",
  description:
    "Face position, front and side capture, landmark structure measurement, capped soft-tissue judgement, PSL out of 8, Potential, consistency safeguards, privacy and honest limitations.",
  alternates: { canonical: "/how-the-scan-works" },
  openGraph: {
    title: "How the MewMax scan works",
    description: "Structure measured. Soft tissue judged in a capped slice. One honest PSL score out of 8.",
    url: "/how-the-scan-works",
    type: "article",
  },
};

const sections: [string, string[]][] = [
  ["1. Position first", [
    "The scan starts before any scoring. The app guides your face into position: centred in the frame, level, at a sensible distance, neutral expression, even light. This is not decoration. Camera distance stretches the nose and shrinks the jaw. Tilt fakes canthal tilt and jaw definition. Harsh light invents angularity that vanishes in daylight.",
    "Controlled position means the score rates your face, not your selfie technique, and it means next month's scan can be honestly compared with today's.",
  ]],
  ["2. Front and side", [
    "You capture a front photo and a side profile. The front view shows width, spacing and harmony: cheekbones against jaw, eye spacing, thirds, symmetry. The side view shows projection: chin, lips, nose and jaw depth. Each view hides what the other reveals, so a serious read needs both.",
  ]],
  ["3. Structure, measured", [
    "Facial landmarks map the geometry of the face: jaw, cheekbones, brow, eyes, nose, lips and chin. From those points the app measures ratios, thirds, taper, symmetry and harmony. This part is deterministic automation. The same face in the same position produces the same structure read every time.",
    "Structure carries the spine of the score because bone is the hardest part to change and the easiest part to measure honestly.",
  ]],
  ["4. Soft tissue, judged in a capped slice", [
    "Geometry alone is blind. Fat can imitate bone width. Clear skin and good hair framing change how structure reads. Leanness decides whether a jawline is definition or just width. So the soft-tissue part of the score, leanness, skin, eye area, hair framing and visible definition, is judged with AI assistance.",
    "That judgement is deliberately capped. It scores only the soft-tissue slice of the 8 points. It can move the result where fat, skin or hair genuinely change the read, but it cannot overturn measured structure, inflate an ordinary face into an elite one, or throw a strong face to the bottom because of one bad judgement.",
  ]],
  ["5. One PSL score out of 8", [
    "Structure points and soft-tissue points assemble into one PSL score out of 8. There is no flattering floor and no inflated ceiling. A face earning a low score receives it, and elite bands stay rare because every module has to be elite at once.",
    "Alongside the score sits Potential: where the face could realistically read after consistent work on the fixable gaps, leanness, skin, hair, posture and presentation. Potential is a work list with a number attached, not a promise.",
  ]],
  ["6. Consistency safeguards", [
    "Guided position removes capture noise. Deterministic structure measurement removes mood. The capped soft-tissue slice limits how far judgement can swing the total. Sanity bounds stop catastrophic errors in either direction. If the soft-tissue judgement cannot complete, the scan fails loudly and asks you to retry rather than quietly handing you a structure-only number dressed as the real thing.",
  ]],
  ["7. Photo quality", [
    "Blur, darkness, heavy shadow, hair covering the hairline or jaw, glasses glare and strong expression all reduce what can be read. The app warns where it can and still scores a found face, because a imperfect photo should give an honest imperfect read, not a rejection. For a baseline you trust, retake in even light with hair off the face.",
  ]],
  ["8. Privacy, plainly", [
    "Landmark measurement happens on your phone. The soft-tissue judgement needs the photo to be processed by our scoring service, so the image is sent securely for that judgement and is not kept as a stored photo library, not sold, and not used to train models. Your account stores scores, measurements, plans and logs so your journey persists. The full detail is on the privacy page.",
  ]],
  ["9. Limitations, honestly", [
    "A scan reads a face in a photo, not a person in a room. Expression, charisma, voice, height, style in motion and familiarity all shape real-world attraction and none of them fit in a number. Scores are estimates with real uncertainty, especially from a single capture.",
    "MewMax is aesthetic guidance, not medical advice. It does not diagnose, and it never recommends surgery or prescription treatment. If a score ever makes you feel worse rather than clearer, put the phone down. The number is a tool, not a verdict on you.",
  ]],
];

export default function HowTheScanWorks() {
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Article",
    headline: "How the MewMax scan works",
    description: "Face position, structure measurement, capped soft-tissue judgement, PSL out of 8, Potential, privacy and limitations.",
    author: { "@type": "Organization", name: "MewMax" },
    publisher: { "@type": "Organization", name: "MewMax" },
  };
  return (
    <article className="mx-auto max-w-3xl px-5 py-14 sm:px-8 lg:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <p className="text-sm font-semibold text-gold">The scan</p>
      <h1 className="font-display mt-4 text-5xl font-semibold leading-[.95] tracking-tight sm:text-6xl">
        How the MewMax scan works
      </h1>
      <p className="mt-7 text-lg leading-relaxed text-bone/90">
        Automation is the spine. Judgement fills the part geometry cannot see, inside a capped slice. Here is the whole method, in plain language.
      </p>
      {sections.map(([title, paras]) => (
        <section key={title} className="mt-12">
          <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
          {paras.map((p) => (
            <p key={p.slice(0, 32)} className="mt-4 leading-relaxed text-muted">{p}</p>
          ))}
        </section>
      ))}
      <aside className="mt-14 rounded-3xl border border-gold/25 bg-ink-2 p-7">
        <h2 className="font-display text-2xl font-semibold">See your number</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Your overall PSL and Potential are free in the app. New to the scale? Read <Link className="font-bold text-gold" href="/learn/psl-scale">what the PSL numbers mean</Link> first.
        </p>
        <Link href="/#app" className="btn-gold mt-6 inline-block rounded-full px-7 py-3.5 text-sm font-semibold tracking-wide">Get the app</Link>
      </aside>
    </article>
  );
}
