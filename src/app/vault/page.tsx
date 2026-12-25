import type { Metadata } from "next";
import Link from "next/link";
import { VAULT_GLOSSARY, VAULT_ALL_GUIDES, VAULT_TOPICS, topicSlug } from "@/lib/vault";

export const metadata: Metadata = {
  title: "The Vault | Looksmaxxing glossary and method guides | MewMax",
  description: `The full MewMax Vault, free to read: ${VAULT_GLOSSARY.length} looksmaxxing terms explained plainly and ${VAULT_ALL_GUIDES.length} method guides covering jaw, skin, hair, mewing, debloating and more.`,
  alternates: { canonical: "/vault" },
};

export default function VaultIndex() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 lg:py-20">
      <p className="text-sm font-semibold text-gold">The Vault</p>
      <h1 className="font-display mt-4 text-5xl font-semibold leading-[.95] tracking-tight sm:text-6xl">Every term. Every method. Free to read.</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted">
        {VAULT_GLOSSARY.length.toLocaleString()} looksmaxxing terms explained in plain language and {VAULT_ALL_GUIDES.length} method guides, the same Vault that lives in the MewMax app. Reading is free. The app turns it into your daily plan: exactly what to do today, when, and why it targets your scan, with no guessing.
      </p>
      <form action="/vault/search" method="get" className="mt-8 flex max-w-xl gap-3">
        <input name="q" type="search" placeholder="Search the Vault, try canthal tilt or debloat" aria-label="Search the Vault" className="h-12 flex-1 rounded-full border border-white/15 bg-ink-2 px-5 text-sm text-bone outline-none placeholder:text-muted focus:border-gold/60" />
        <button type="submit" className="btn-gold rounded-full px-6 text-sm font-bold">Search</button>
      </form>

      <h2 className="font-display mt-16 text-3xl font-semibold tracking-tight">Method guides</h2>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {VAULT_ALL_GUIDES.map((g) => (
          <Link prefetch={false} key={g.slug} href={`/vault/guides/${g.slug}`} className="rounded-3xl border border-white/10 bg-ink-2 p-6 transition hover:border-gold/40">
            <p className="text-xs font-bold uppercase tracking-wide text-gold">{g.topic} · {g.readMins} min{g.warning ? " · safety first" : ""}</p>
            <h3 className="font-display mt-2 text-xl font-semibold">{g.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{g.blurb}</p>
          </Link>
        ))}
      </div>

      <h2 className="font-display mt-16 text-3xl font-semibold tracking-tight">Glossary by topic</h2>
      <div className="mt-6 flex flex-wrap gap-2">
        {VAULT_TOPICS.map((t) => (
          <a key={t} href={`#${topicSlug(t)}`} className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-muted transition hover:border-gold/50 hover:text-bone">{t.toLowerCase()}</a>
        ))}
      </div>
      {VAULT_TOPICS.map((topic) => {
        const items = VAULT_GLOSSARY.filter((x) => x.topic === topic);
        if (!items.length) return null;
        return (
          <section key={topic} id={topicSlug(topic)} className="mt-12 scroll-mt-32">
            <h3 className="font-display text-2xl font-semibold capitalize">{topic.toLowerCase()} <span className="text-base font-normal text-muted">({items.length})</span></h3>
            <ul className="mt-4 grid gap-x-8 gap-y-1.5 text-sm sm:grid-cols-2 lg:grid-cols-3">
              {items.map((x) => (
                <li key={x.id}><Link prefetch={false} href={`/vault/${x.id}`} className="text-muted transition hover:text-bone">{x.term}</Link></li>
              ))}
            </ul>
          </section>
        );
      })}
      <aside className="mt-16 rounded-3xl border border-gold/25 bg-ink-2 p-7">
        <h2 className="font-display text-2xl font-semibold">Reading is free. Knowing your number is better.</h2>
        <p className="mt-3 text-sm leading-relaxed text-muted">Get your free AI PSL score and Potential in the app. Pro unlocks your region breakdown, strengths, biggest lever and protocols built by your coach around your weakest signals.</p>
        <Link href="/#app" className="btn-gold mt-6 inline-block rounded-full px-7 py-3.5 text-sm font-semibold">Get the app</Link>
      </aside>
    </div>
  );
}
