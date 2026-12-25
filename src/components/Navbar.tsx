import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
const links=[
 {href:"/how-the-scan-works",label:"The scan"},
 {href:"/guides",label:"Guides"},
 {href:"/calculators",label:"Toolbox"},
 {href:"/#app",label:"Pricing"},
];
const learnLinks=[
 {href:"/learn/psl-scale",label:"PSL scoring"},
 {href:"/learn/facial-harmony",label:"Face structure"},
 {href:"/learn/eye-area",label:"Eyes"},
 {href:"/learn/skin-quality",label:"Skin and hair"},
 {href:"/learn/softmaxxing",label:"Methods"},
 {href:"/vault",label:"Vault glossary"},
];
export default function Navbar(){
 return(<header className="sticky top-0 z-50 border-b border-white/10 bg-ink/90 backdrop-blur-xl">
  <div className="mx-auto max-w-7xl px-5 sm:px-8">
   <div className="flex items-center justify-between gap-3 py-3">
    <Link href="/" className="flex items-center gap-2.5 font-display text-xl font-semibold tracking-tight" aria-label="MewMax home">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo.svg" alt="" width={34} height={34} className="h-[34px] w-[34px] rounded-[9px]" /><span>Mew<span className="text-gold">Max</span></span></Link>
    <nav className="hidden items-center gap-5 text-sm font-medium text-muted lg:flex">
     <Link href="/how-the-scan-works" className="transition hover:text-bone">The scan</Link>
     <span className="group relative">
      <Link href="/learn" className="font-bold text-gold transition hover:text-bone">Learn PSL</Link>
      <span className="invisible absolute left-1/2 top-full z-50 w-56 -translate-x-1/2 pt-3 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
       <span className="block rounded-2xl border border-white/10 bg-ink-2 p-2 shadow-2xl">
        {learnLinks.map(l=>(<Link prefetch={false} key={l.href} href={l.href} className="block rounded-xl px-3.5 py-2.5 transition hover:bg-ink-3 hover:text-bone">{l.label}</Link>))}
       </span>
      </span>
     </span>
     {links.slice(1).map(l=>(<Link key={l.href} href={l.href} className="transition hover:text-bone">{l.label}</Link>))}
     <Link href="/#creators" className="transition hover:text-bone">Creators</Link>
    </nav>
    <div className="flex items-center gap-3 text-sm font-medium text-muted">
     <ThemeToggle />
     <Link href="/#app" className="btn-gold rounded-full px-5 py-2.5 text-sm font-semibold">Get the app</Link>
    </div>
   </div>
   <nav aria-label="Sections" className="flex gap-5 overflow-x-auto whitespace-nowrap pb-3 text-sm font-medium text-muted [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
    <Link href="/how-the-scan-works" className="transition hover:text-bone">The scan</Link>
    <Link href="/learn" className="font-bold text-gold">Learn PSL</Link>
    <Link href="/vault" className="transition hover:text-bone">Vault</Link>
    {links.slice(1).map(l=>(<Link key={l.href} href={l.href} className="transition hover:text-bone">{l.label}</Link>))}
   </nav>
  </div></header>);
}
