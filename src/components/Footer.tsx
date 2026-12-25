import Link from "next/link";
import { LEARN, LEARN_CATEGORIES } from "@/lib/learn";

const product: [string, string][] = [
  ["How the AI scan works", "/how-the-scan-works"],
  ["Pricing", "/#app"],
  ["Creator templates", "/creator"],
  ["Creator portal", "/portal"],
  ["Guides", "/guides"],
  ["Toolbox and calculators", "/calculators"],
  ["The Vault glossary", "/vault"],
  ["Learn PSL", "/learn"],
];
const company: [string, string][] = [
  ["About", "/about"],
  ["Contact", "/contact"],
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
  ["Cookies", "/cookies"],
];

function Col({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <nav aria-label={title} className="min-w-0">
      <p className="text-[13px] font-bold uppercase tracking-wide text-gold">{title}</p>
      <ul className="mt-2.5 space-y-1.5 text-sm leading-snug text-muted">
        {items.map(([label, href]) => (
          <li key={href}><Link href={href} className="transition hover:text-bone">{label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-ink-2">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
        <div className="grid gap-10 rounded-3xl border border-white/10 bg-ink-3/40 p-6 sm:p-8 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-3 font-display text-2xl font-semibold">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo.svg" alt="" width={40} height={40} className="h-10 w-10 rounded-[10px]" /><span>Mew<span className="text-gold">Max</span></span></p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
              AI PSL score out of 8, specialised AI face analysis, and protocols built by your coach. Scanning lives in the app.
            </p>
            <p className="mt-3 text-xs text-muted/70">Not medical advice. Aesthetic guidance only.</p>
          </div>
          <div className="grid grid-cols-2 gap-8 lg:contents">
            <Col title="Product" items={product} />
            <Col title="Company" items={company} />
          </div>
        </div>
        <div className="mt-8 rounded-3xl border border-white/10 bg-ink-3/40 p-6 sm:p-8">
          <p className="font-display text-xl font-semibold">
            <Link href="/learn" className="hover:text-gold">Learn the language</Link>
            <span className="ml-3 align-middle text-sm font-normal text-muted">PSL, structure, eyes, skin and every term in between.</span>
          </p>
          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-3 xl:grid-cols-4">
            {LEARN_CATEGORIES.map((cat) => (
              <div key={cat} className="border-l border-white/10 pl-4">
                <Col
                  title={cat}
                  items={LEARN.filter((x) => x.category === cat).map((x) => [x.title, `/learn/${x.slug}`])}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-5 pb-24 pt-5 text-xs text-muted/60 sm:px-8">© 2026 MewMax. All rights reserved.</div>
      </div>
    </footer>
  );
}
