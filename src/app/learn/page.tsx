import type { Metadata } from "next";
import Link from "next/link";
import { LEARN, LEARN_CATEGORIES } from "@/lib/learn";
export const metadata: Metadata = {
 title: "Learn looksmaxxing, PSL and facial structure | MewMax",
 description: "Plain-English guides to the PSL scale, facial harmony, jawline, canthal tilt, debloat, softmaxxing and every looksmaxxing term that matters.",
 alternates: { canonical: "/learn" },
 openGraph: { title: "MewMax Learn", description: "PSL, structure, eyes, skin, hair and softmaxxing, explained honestly.", url: "/learn", type: "website" },
};
export default function LearnHub(){
 return(<div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
  <p className="text-sm font-semibold text-gold">MewMax Learn</p>
  <h1 className="font-display mt-4 max-w-3xl text-5xl font-semibold leading-[.95] tracking-tight sm:text-7xl">Know the language.</h1>
  <p className="mt-6 max-w-2xl leading-relaxed text-muted">Every term that matters, explained without forum mythology: what it means, what actually moves it, and what is a waste of money. Start with <Link className="font-bold text-gold" href="/how-the-scan-works">how the MewMax scan works</Link>.</p>
  {LEARN_CATEGORIES.map(cat=>(<section key={cat} className="mt-14">
   <h2 className="font-display text-2xl font-semibold tracking-tight">{cat}</h2>
   <div className="mt-5 grid gap-px overflow-hidden rounded-3xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
    {LEARN.filter(x=>x.category===cat).map(x=>(<Link prefetch={false} key={x.slug} href={`/learn/${x.slug}`} className="group bg-ink-2 p-6 transition hover:bg-ink-3">
      <h3 className="font-display text-lg font-semibold group-hover:text-gold">{x.title}</h3>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{x.definition}</p>
      <span className="mt-4 block text-sm font-semibold text-gold">Read →</span></Link>))}
   </div></section>))}
 </div>);
}
