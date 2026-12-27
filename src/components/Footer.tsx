import Link from "next/link";
import { LEARN } from "@/lib/learn";

const product: [string, string][] = [
  ["How the AI scan works", "/how-the-scan-works"],
  ["Pricing", "/#app"],
  ["Creator templates", "/creator"],
  ["Creator portal", "/portal"],
  ["Guides", "/guides"],
  ["Blog", "/blog"],
  ["FAQ", "/faq"],
  ["Toolbox and calculators", "/calculators"],
  ["The Vault glossary", "/vault"],
  ["Learn PSL", "/learn"],
];
const company: [string, string][] = [
  ["About", "/about"],
  ["Contact", "/contact"],
  ["mewmaxapp@gmail.com", "mailto:mewmaxapp@gmail.com"],
];
const legal: [string, string][] = [
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
  ["Cookies", "/cookies"],
];
const creators: [string, string][] = [
  ["Creator templates", "/creator"],
  ["Ascend template", "/creator/ascend-template"],
  ["Ratings template", "/creator/ratings-template"],
  ["Clean ratings template", "/creator/clean-ratings-template"],
  ["Video examples", "/creator/video-examples"],
  ["Creator portal", "/portal"],
];

/* Balanced Learn columns so no column detaches or leaves a blank
   well beside it (Zayne, 2026-12-25). All 46 pages stay linked. */
const LEARN_COLUMNS: string[][] = [
  ["Face structure"],
  ["PSL and scoring", "Photo and rating"],
  ["Culture and terms", "Methods"],
  ["Eyes", "Skin, hair and leanness"],
];

function Col({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <nav aria-label={title} className="min-w-0">
      <p className="text-[13px] font-bold uppercase tracking-wide text-gold">{title}</p>
      <ul className="mt-2.5 space-y-1.5 text-sm leading-snug text-muted">
        {items.map(([label, href]) => (
          <li key={href}><Link href={href} className="inline-block py-[3px] transition hover:text-bone">{label}</Link></li>
        ))}
      </ul>
    </nav>
  );
}

function StoreBadges() {
  return (
    <div className="mt-5 flex flex-wrap gap-2.5 sm:gap-3">
      <span className="inline-flex items-center gap-2.5 rounded-xl border border-white/20 bg-black px-3 py-2 sm:px-4 text-left leading-tight text-white">
        <svg viewBox="0 0 384 512" aria-hidden="true" className="h-7 w-6 shrink-0"><path fill="currentColor" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" /></svg>
        <span><small className="block text-[11px]">Coming soon on the</small><b className="block whitespace-nowrap text-base font-semibold sm:text-lg">App Store</b></span>
      </span>
      <span className="inline-flex items-center gap-2.5 rounded-xl border border-white/20 bg-black px-3 py-2 sm:px-4 text-left leading-tight text-white">
        <svg className="h-7 w-6 shrink-0" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M10 4.8C8.2 3.8 6 5.1 6 8v32c0 2.9 2.2 4.2 4 3.2L26 24Z"/><path fill="#34A853" d="M10 4.8 37.5 20.4 26 24Z"/><path fill="#FBBC04" d="M26 24l11.5-3.6c3.2 1.9 3.2 5.3 0 7.2Z"/><path fill="#EA4335" d="M10 43.2 26 24l11.5 3.6Z"/></svg>
        <span><small className="block text-[11px]">COMING SOON ON</small><b className="block whitespace-nowrap text-base font-semibold sm:text-lg">Google Play</b></span>
      </span>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-ink-2">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-[1.6fr_1fr_.7fr_1fr_.7fr]">
          <div className="col-span-2 lg:col-span-1">
            <p className="flex items-center gap-3 font-display text-2xl font-semibold">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo.svg" alt="" width={40} height={40} className="h-10 w-10 rounded-[10px]" /><span>MewMax</span></p>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted">
              AI PSL score out of 8, specialised AI face analysis, food scanning, and protocols built by your coach. Scanning lives in the app.
            </p>
            <p className="mt-3 text-xs text-muted/70">Not medical advice. Aesthetic guidance only.</p>
            <StoreBadges />
          </div>
          <Col title="Product" items={product} />
          <Col title="Company" items={company} />
          <Col title="Creators" items={creators} />
          <Col title="Legal" items={legal} />
        </div>
        <div className="mt-10 border-t border-white/10 pt-8">
          <p className="font-display text-xl font-semibold">
            <Link href="/learn" className="hover:text-gold">Learn the language</Link>
            <span className="ml-3 align-middle text-sm font-normal text-muted">PSL, structure, eyes, skin and every term in between. All {LEARN.length} Learn pages kept.</span>
          </p>
          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
            {LEARN_COLUMNS.map((cats) => (
              <div key={cats.join("-")} className="space-y-8">
                {cats.map((cat) => (
                  <Col
                    key={cat}
                    title={cat}
                    items={LEARN.filter((x) => x.category === cat).map((x) => [x.title, `/learn/${x.slug}`])}
                  />
                ))}
              </div>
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
