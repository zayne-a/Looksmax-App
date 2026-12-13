import Link from "next/link";
import AccountLink from "@/components/AccountLink";
const links=[
 {href:"/how-the-scan-works",label:"The scan"},
 {href:"/learn",label:"Learn"},
 {href:"/guides",label:"Guides"},
 {href:"/calculators",label:"Toolbox"},
 {href:"/#app",label:"Pricing"},
];
export default function Navbar(){
 return(<header className="sticky top-0 z-50 border-b border-white/10 bg-ink/90 backdrop-blur-xl">
  <div className="mx-auto max-w-7xl px-5 sm:px-8">
   <div className="flex items-center justify-between gap-4 py-4">
    <Link href="/" className="font-display text-xl font-semibold tracking-tight" aria-label="MewMax home">Mew<span className="text-gold">Max</span></Link>
    <nav className="hidden items-center gap-7 text-sm font-medium text-muted lg:flex">
     {links.map(l=>(<Link key={l.href} href={l.href} className="transition hover:text-bone">{l.label}</Link>))}
     <AccountLink/>
    </nav>
    <div className="flex items-center gap-4 text-sm font-medium text-muted">
     <span className="lg:hidden"><AccountLink/></span>
     <Link href="/#app" className="btn-gold rounded-full px-5 py-2.5 text-sm font-semibold">Get the app</Link>
    </div>
   </div>
   <nav aria-label="Sections" className="flex gap-5 overflow-x-auto whitespace-nowrap pb-3 text-sm font-medium text-muted [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden">
    {links.map(l=>(<Link key={l.href} href={l.href} className="transition hover:text-bone">{l.label}</Link>))}
   </nav>
  </div></header>);
}
