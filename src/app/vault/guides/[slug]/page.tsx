import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VAULT_ALL_GUIDES, vaultGuideBySlug } from "@/lib/vault";

export function generateStaticParams() { return VAULT_ALL_GUIDES.map((g) => ({ slug: g.slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const g = vaultGuideBySlug(slug); if (!g) return {};
  return { title: `${g.title} | MewMax Vault guide`, description: g.blurb.slice(0, 155), alternates: { canonical: `/vault/guides/${g.slug}` },
    openGraph: { title: g.title, description: g.blurb, url: `/vault/guides/${g.slug}`, type: "article" } };
}
export default async function VaultGuide({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const g = vaultGuideBySlug(slug); if (!g) notFound();
  const related = VAULT_ALL_GUIDES.filter((y) => y.topic === g.topic && y.slug !== g.slug).slice(0, 3);
  return (
    <article className="mx-auto max-w-3xl px-5 py-14 sm:px-8 lg:py-20">
      <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href="/vault" className="hover:text-bone">Vault</Link> <span aria-hidden>/</span> <span className="text-gold">{g.topic}</span></nav>
      <h1 className="font-display mt-5 text-5xl font-semibold leading-[.95] tracking-tight sm:text-6xl">{g.title}</h1>
      <p className="mt-4 text-sm text-muted">{g.readMins} minute read{g.warning ? " · safety first, read the warnings" : ""}</p>
      <p className="mt-7 text-lg leading-relaxed text-bone/90">{g.intro}</p>
      {g.sections.map((sec) => (
        <section key={sec.heading} className="mt-12">
          <h2 className="font-display text-2xl font-semibold tracking-tight">{sec.heading}</h2>
          {sec.paragraphs?.map((p) => (<p key={p.slice(0, 40)} className="mt-4 leading-relaxed text-muted">{p}</p>))}
          {sec.steps && (<ol className="mt-5 list-decimal space-y-2.5 pl-5 leading-relaxed text-muted">{sec.steps.map((st) => (<li key={st.slice(0, 40)}>{st}</li>))}</ol>)}
        </section>
      ))}
      {g.mistakes.length > 0 && (<>
        <h2 className="font-display mt-12 text-2xl font-semibold">Mistakes to avoid</h2>
        <ul className="mt-5 space-y-3">{g.mistakes.map((m) => (<li key={m.slice(0, 40)} className="flex gap-3 leading-relaxed text-muted"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{m}</li>))}</ul>
      </>)}
      <h2 className="font-display mt-12 text-2xl font-semibold">Bottom line</h2>
      <p className="mt-4 leading-relaxed text-muted">{g.bottomLine}</p>
      <aside className="mt-12 rounded-3xl border border-gold/25 bg-ink-2 p-7">
        <h2 className="font-display text-2xl font-semibold">Turn reading into a plan</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">Get your free AI PSL score and Potential in the app. Pro gives you a coach that builds your daily plan around your scan, skin, style, diet, exercise and sleep in clock order, then audits your day and adjusts tomorrow.</p>
        <Link href="/#app" className="btn-gold mt-6 inline-block rounded-full px-7 py-3.5 text-sm font-semibold">Get the app</Link>
      </aside>
      {related.length > 0 && (<>
        <h2 className="font-display mt-12 text-2xl font-semibold">Related guides</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">{related.map((r) => (<Link key={r.slug} href={`/vault/guides/${r.slug}`} className="rounded-2xl border border-white/10 bg-ink-2 p-5 font-display font-semibold transition hover:border-gold/40 hover:text-gold">{r.title}</Link>))}</div>
      </>)}
    </article>
  );
}
