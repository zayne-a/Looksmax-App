import Link from "next/link";
import { LEARN, LEARN_CATEGORIES } from "@/lib/learn";

const product: [string, string][] = [
  ["How the scan works", "/how-the-scan-works"],
  ["Pricing", "/#app"],
  ["Creator templates", "/creator"],
  ["Creator portal", "/portal"],
  ["Guides", "/guides"],
  ["Toolbox", "/calculators"],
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
    <nav aria-label={title}>
      <p className="text-sm font-semibold text-gold">{title}</p>
      <ul className="mt-4 space-y-2.5 text-sm text-muted">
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
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_1fr_1fr]">
          <div>
            <p className="font-display text-2xl font-semibold">Mew<span className="text-gold">Max</span></p>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
              Your face, measured. A PSL score out of 8 and a daily routine built from your weakest signals. Scanning lives in the app.
            </p>
            <p className="mt-4 text-xs text-muted/70">Not medical advice. Aesthetic guidance only.</p>
          </div>
          <Col title="Product" items={product} />
          <Col title="Company" items={company} />
        </div>
        <div className="mt-16 border-t border-white/10 pt-10">
          <p className="font-display text-xl font-semibold">
            <Link href="/learn" className="hover:text-gold">Learn</Link>
          </p>
          <div className="mt-8 grid gap-10 sm:grid-cols-2 lg:grid-cols-3">
            {LEARN_CATEGORIES.map((cat) => (
              <Col
                key={cat}
                title={cat}
                items={LEARN.filter((x) => x.category === cat).map((x) => [x.title, `/learn/${x.slug}`])}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-5 py-5 text-xs text-muted/60 sm:px-8">© 2026 MewMax. All rights reserved.</div>
      </div>
    </footer>
  );
}
