import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VAULT_GLOSSARY, vaultTermById, topicSlug } from "@/lib/vault";

export function generateStaticParams() { return VAULT_GLOSSARY.map((x) => ({ term: x.id })); }
export async function generateMetadata({ params }: { params: Promise<{ term: string }> }): Promise<Metadata> {
  const { term } = await params; const x = vaultTermById(term); if (!x) return {};
  const description = x.definition.slice(0, 155);
  return { title: `${x.term} meaning | MewMax Vault`, description, alternates: { canonical: `/vault/${x.id}` },
    openGraph: { title: `${x.term} meaning`, description, url: `/vault/${x.id}`, type: "article" },
    twitter: { card: "summary_large_image", title: `${x.term} meaning`, description } };
}
export default async function VaultTerm({ params }: { params: Promise<{ term: string }> }) {
  const { term } = await params; const x = vaultTermById(term); if (!x) notFound();
  const related = VAULT_GLOSSARY.filter((y) => y.topic === x.topic && y.id !== x.id).slice(0, 6);
  const jsonLd = { "@context": "https://schema.org", "@type": "DefinedTerm", name: x.term, description: x.definition, inDefinedTermSet: "MewMax Vault" };
  return (
    <article className="mx-auto max-w-3xl px-5 py-14 sm:px-8 lg:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href="/vault" className="hover:text-bone">Vault</Link> <span aria-hidden>/</span> <Link href={`/vault#${topicSlug(x.topic)}`} className="capitalize hover:text-bone">{x.topic.toLowerCase()}</Link></nav>
      <h1 className="font-display mt-5 text-5xl font-semibold leading-[.95] tracking-tight sm:text-6xl">{x.term}</h1>
      <p className="mt-7 text-lg leading-relaxed text-bone/90">{x.definition}</p>
      <h2 className="font-display mt-12 text-2xl font-semibold">Why it matters</h2>
      <p className="mt-4 leading-relaxed text-muted">{x.whyItMatters}</p>
      <aside className="mt-12 rounded-3xl border border-gold/25 bg-ink-2 p-7">
        <h2 className="font-display text-2xl font-semibold">See it on your face</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">The MewMax AI analysis reads your face front and side and gives one honest AI PSL score out of 8 with your Potential, free to see. Pro unlocks the region breakdown, strengths, biggest lever and a daily plan built by your coach, so you know exactly what to do today and why.</p>
        <Link href="/#app" className="btn-gold mt-6 inline-block rounded-full px-7 py-3.5 text-sm font-semibold">Get the app</Link>
      </aside>
      <h2 className="font-display mt-12 text-2xl font-semibold">Related terms</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {related.map((r) => (<Link key={r.id} href={`/vault/${r.id}`} className="rounded-2xl border border-white/10 bg-ink-2 p-5 font-display font-semibold transition hover:border-gold/40 hover:text-gold">{r.term}</Link>))}
      </div>
    </article>
  );
}
