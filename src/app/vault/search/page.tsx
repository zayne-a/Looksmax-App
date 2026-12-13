import type { Metadata } from "next";
import Link from "next/link";
import { VAULT_GLOSSARY, VAULT_ALL_GUIDES } from "@/lib/vault";
export const instant = false;
export const metadata: Metadata = { title: "Search the Vault | MewMax", robots: { index: false } };
export default async function VaultSearch({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams; const needle = q.trim().toLowerCase();
  const terms = needle ? VAULT_GLOSSARY.filter((x) => x.term.toLowerCase().includes(needle) || x.definition.toLowerCase().includes(needle)).slice(0, 100) : [];
  const guides = needle ? VAULT_ALL_GUIDES.filter((g) => g.title.toLowerCase().includes(needle) || g.blurb.toLowerCase().includes(needle)) : [];
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8 lg:py-20">
      <h1 className="font-display text-4xl font-semibold tracking-tight">Search the Vault</h1>
      <form action="/vault/search" method="get" className="mt-6 flex gap-3">
        <input name="q" type="search" defaultValue={q} aria-label="Search the Vault" className="h-12 flex-1 rounded-full border border-white/15 bg-ink-2 px-5 text-sm text-bone outline-none focus:border-gold/60" />
        <button type="submit" className="btn-gold rounded-full px-6 text-sm font-bold">Search</button>
      </form>
      {needle && <p className="mt-6 text-sm text-muted">{terms.length} terms and {guides.length} guides for “{q}”.</p>}
      <ul className="mt-6 space-y-3">
        {guides.map((g) => (<li key={g.slug}><Link href={`/vault/guides/${g.slug}`} className="font-display text-lg font-semibold hover:text-gold">{g.title}</Link><p className="text-sm text-muted">{g.blurb}</p></li>))}
        {terms.map((x) => (<li key={x.id}><Link href={`/vault/${x.id}`} className="font-display text-lg font-semibold hover:text-gold">{x.term}</Link><p className="line-clamp-2 text-sm text-muted">{x.definition}</p></li>))}
      </ul>
      <p className="mt-10 text-sm text-muted"><Link href="/vault" className="font-semibold text-gold hover:underline">Browse the whole Vault</Link></p>
    </div>
  );
}
