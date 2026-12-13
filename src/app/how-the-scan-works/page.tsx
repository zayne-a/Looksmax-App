import type { Metadata } from "next";
import Link from "next/link";
import FeatureRanking from "@/components/FeatureRanking";

export const metadata: Metadata = {
  title: "How the MewMax AI scan works | AI PSL score out of 8",
  description:
    "How the MewMax AI PSL analysis works: guided front and side photos, specialised AI face analysis of bone, harmony, leanness, skin, eyes and hair, your score out of 8, Potential, strengths, biggest lever and personalised protocols.",
  alternates: { canonical: "/how-the-scan-works" },
  openGraph: {
    title: "How the MewMax scan works",
    description: "Specialised AI face analysis, front and side. One honest AI PSL score out of 8, with Potential, strengths and your biggest lever.",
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
    "You capture a front photo and a side profile. The front view shows width, spacing and harmony: cheekbones against jaw, eye spacing, thirds, symmetry. The side view shows projection: chin, lips, nose and jaw depth. Each view hides what the other reveals, so the AI reads front and side together. From the side, chin, lips, nose and jaw are judged as one coupled profile, not as separate parts with one ideal line for every face.",
  ]],
  ["3. The AI reads your structure", [
    "The MewMax AI analysis system reads your jaw, cheekbones, brow, eyes, nose, lips and chin, and how they fit together: proportions, thirds, taper, symmetry, harmony, dimorphism and angularity. No single ratio decides anything; the whole face is read together. Bone is the hardest part to change, so it carries real weight in your score.",
  ]],
  ["4. Leanness, skin, eyes and hair", [
    "Bone is only half the read. Fat can imitate bone width. Clear skin and good hair framing change how structure shows. Leanness decides whether a jawline is definition or just width. Skin texture, redness and the under-eye area change how healthy and rested a face reads, whatever the bone underneath. Brow shape frames the eyes, and the hairline frames the whole face. So the AI analysis weighs leanness, skin, eye area, hair framing and visible definition alongside your structure, the way a trained eye would.",
  ]],
  ["5. One AI PSL score out of 8, and the breakdown behind it", [
    "It all comes together as one AI PSL score out of 8. There is no flattering floor and no inflated ceiling. A face earning a low score receives it, and elite bands stay rare because every module has to be elite at once.",
    "Pro unlocks the region breakdown behind the number, jaw, cheekbones, eyes, harmony, skin, leanness and hair, with your strengths and biggest lever named, and your AI coach turns that into daily protocols. Alongside the score sits Potential: where the face could realistically read after consistent work on the fixable gaps, leanness, skin, hair, posture and presentation. Potential is a work list with a number attached, not a promise.",
  ]],
  ["6. Built to be consistent", [
    "Guided position removes capture noise, so the same face scanned the same way reads the same way. That is what makes rescans meaningful: when the number moves, your face moved, not the camera. If a scan cannot complete, the app says so and asks you to retry rather than inventing a number.",
  ]],
  ["7. Photo quality", [
    "Blur, darkness, heavy shadow, hair covering the hairline or jaw, glasses glare and strong expression all reduce what can be read. The app warns where it can and still scores a found face, because a imperfect photo should give an honest imperfect read, not a rejection. For a baseline you trust, retake in even light with hair off the face.",
  ]],
  ["8. Privacy, plainly", [
    "Your photos are sent securely to our scoring service for the AI analysis. They are not kept as a stored photo library, not sold, and not used to train models. Your account stores scores, measurements, plans and logs so your journey persists. The full detail is on the privacy page.",
  ]],
  ["9. Limitations, honestly", [
    "A scan reads a face in a photo, not a person in a room. Expression, charisma, voice, height, style in motion and familiarity all shape real-world attraction and none of them fit in a number. Scores are estimates with real uncertainty, especially from a single capture.",
    "MewMax is aesthetic guidance, not medical advice. It does not diagnose, and it never recommends surgery or prescription treatment. If a score ever makes you feel worse rather than clearer, put the phone down. The number is a tool, not a verdict on you.",
  ]],
];

export default function HowTheScanWorks() {
  const jsonLd = {
    "@context": "https://schema.org", "@type": "Article",
    headline: "How the MewMax AI scan works",
    description: "Specialised AI face analysis: guided position, front and side photos, bone, harmony, leanness, skin, eyes and hair, AI PSL score out of 8, Potential and personalised protocols.",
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
        A specialised AI analysis, built for looksmaxxing, not a generic beauty score. Here is what happens when you scan, in plain language.
      </p>
      {sections.map(([title, paras]) => (
        <section key={title} className="mt-12">
          <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
          {paras.map((p) => (
            <p key={p.slice(0, 32)} className="mt-4 leading-relaxed text-muted">{p}</p>
          ))}
        </section>
      ))}

      <section className="mt-16">
        <h2 className="font-display text-3xl font-semibold tracking-tight">Feature ranking: what moves PSL</h2>
        <p className="mt-4 leading-relaxed text-muted">The features the AI analysis reads, in qualitative tiers, with the maxing lever for each.</p>
        <div className="mt-8"><FeatureRanking /></div>
      </section>
      <section id="evidence" className="mt-16 rounded-3xl border border-white/10 bg-ink-2 p-7">
        <h2 className="font-display text-3xl font-semibold tracking-tight">What the score is built on</h2>
        <p className="mt-4 leading-relaxed text-muted">Three different kinds of knowledge go into a MewMax read. Keeping them separate is what makes the number honest.</p>
        <div className="mt-8 space-y-8">
          <article>
            <h3 className="font-display text-xl font-semibold">1. Community PSL language</h3>
            <p className="mt-2 leading-relaxed text-muted">PSL is a scale from looksmaxxing communities. There is no official body behind it and no universal cut-off for bands like chad or normie. MewMax uses the language because it is the language users think in, and explains it plainly in the <Link className="font-semibold text-gold underline-offset-4 hover:underline" href="/learn/psl-scale">glossary</Link>, without pretending forum opinion is science.</p>
          </article>
          <article>
            <h3 className="font-display text-xl font-semibold">2. Facial research</h3>
            <p className="mt-2 leading-relaxed text-muted">Research supports some signals with real limits. Averageness, symmetry and sexual dimorphism are associated with attractiveness, but effects vary by sex and study. Even, homogeneous skin is read as healthier and more attractive. Facial fat is readable from a face, and leaner usually reads healthier, but thinner is not better forever. A mild upward eye tilt can help; more is not always better. The classic thirds and fifths are drawing canons, not how most real faces are built. FWHR, the width-to-height ratio forums love, is contested and tracks dominance more than attractiveness. Side profiles work as a coupled system of chin, lips, nose and jaw, with norms that differ across populations.</p>
            <ul className="mt-4 space-y-2 text-sm leading-relaxed text-muted">
              {[
                ["Skin texture and colour in facial attractiveness (PubMed)","https://pubmed.ncbi.nlm.nih.gov/11334223/"],
                ["Facial skin homogeneity and attractiveness (PMC)","https://pmc.ncbi.nlm.nih.gov/articles/PMC9667065/"],
                ["Facial width-to-height ratio meta-analyses (PLOS ONE)","https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0132726"],
                ["Neoclassical thirds and fifths canons tested (PMC)","https://pmc.ncbi.nlm.nih.gov/articles/PMC9941299/"],
                ["Medial canthal tilt and attractiveness (PubMed)","https://pubmed.ncbi.nlm.nih.gov/17237692/"],
                ["Facial profile perception, front and side together (PMC)","https://pmc.ncbi.nlm.nih.gov/articles/PMC9214441/"],
              ].map(([label,href])=>(
                <li key={href}><a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-gold underline-offset-4 hover:underline">{label}</a></li>
              ))}
            </ul>
          </article>
          <article>
            <h3 className="font-display text-xl font-semibold">3. MewMax checks</h3>
            <p className="mt-2 leading-relaxed text-muted">On top of that, MewMax adds its own safeguards: guided face position so the score rates your face and not your selfie technique, front and side read together, consistency checks so rescans can be honestly compared, and a feature-by-feature breakdown that names your strengths and biggest lever. Your protocols then target the fixable gaps, leanness, skin, hair, sleep and presentation, instead of chasing bone you cannot change.</p>
          </article>
        </div>
      </section>
      <aside className="mt-14 rounded-3xl border border-gold/25 bg-ink-2 p-7">
        <h2 className="font-display text-2xl font-semibold">See your number</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          Your AI PSL score and Potential are free in the app. New to the scale? Read <Link className="font-bold text-gold" href="/learn/psl-scale">what the PSL numbers mean</Link> first.
        </p>
        <Link href="/#app" className="btn-gold mt-6 inline-block rounded-full px-7 py-3.5 text-sm font-semibold tracking-wide">Get the app</Link>
      </aside>
    </article>
  );
}
