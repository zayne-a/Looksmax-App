"use client";

import { useState } from "react";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import ThemeSwitcher from "@/components/ThemeSwitcher";
const links=[
 {href:"/guides",label:"Guides"},
 {href:"/blog",label:"Blog"},
 {href:"/calculators",label:"Toolbox"},
 {href:"/faq",label:"FAQ"},
];
const learnLinks=[
 {href:"/learn/psl-scale",label:"PSL scoring"},
 {href:"/learn/facial-harmony",label:"Face structure"},
 {href:"/learn/eye-area",label:"Eyes"},
 {href:"/learn/skin-quality",label:"Skin and hair"},
 {href:"/learn/softmaxxing",label:"Methods"},
 {href:"/vault",label:"Vault glossary"},
];
const mobileLinks=[
 {href:"/learn",label:"Learn PSL"},
 {href:"/vault",label:"Vault"},
 {href:"/guides",label:"Guides"},
 {href:"/blog",label:"Blog"},
 {href:"/calculators",label:"Toolbox"},
 {href:"/faq",label:"FAQ"},
 {href:"/#creators",label:"Creators"},
];

function StoreBadges() {
 return (
  <div className="flex flex-col gap-2.5">
   <span className="inline-flex min-h-[54px] items-center gap-3 rounded-xl border border-white/20 bg-black px-4 py-2 text-left leading-tight text-white">
    <svg viewBox="0 0 384 512" aria-hidden="true" className="h-7 w-6 shrink-0"><path fill="currentColor" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" /></svg>
    <span><small className="block text-[11px]">Coming soon on the</small><b className="block text-lg font-semibold">App Store</b></span>
   </span>
   <span className="inline-flex min-h-[54px] items-center gap-3 rounded-xl border border-white/20 bg-black px-4 py-2 text-left leading-tight text-white">
    <svg className="h-7 w-6 shrink-0" viewBox="0 0 48 48" aria-hidden="true"><path fill="#4285F4" d="M10 4.8C8.2 3.8 6 5.1 6 8v32c0 2.9 2.2 4.2 4 3.2L26 24Z"/><path fill="#34A853" d="M10 4.8 37.5 20.4 26 24Z"/><path fill="#FBBC04" d="M26 24l11.5-3.6c3.2 1.9 3.2 5.3 0 7.2Z"/><path fill="#EA4335" d="M10 43.2 26 24l11.5 3.6Z"/></svg>
    <span><small className="block text-[11px]">COMING SOON ON</small><b className="block text-lg font-semibold">Google Play</b></span>
   </span>
  </div>
 );
}

export default function Navbar(){
 const [open,setOpen]=useState(false);
 return(<header className="sticky top-0 z-50 border-b border-white/10 bg-ink/90 backdrop-blur-xl">
  <div className="mx-auto max-w-7xl px-4 sm:px-8">
   <div className="flex items-center justify-between gap-3 py-3">
    <Link href="/" className="flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight sm:text-xl" aria-label="MewMax home">{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo.svg" alt="" width={34} height={34} className="h-[34px] w-[34px] rounded-[9px]" /><span>Mew<span className="text-gold">Max</span></span></Link>
    <nav className="hidden items-center gap-5 text-sm font-medium text-muted lg:flex">
     <span className="group relative">
      <Link href="/learn" className="font-bold text-gold transition hover:text-bone">Learn PSL</Link>
      <span className="invisible absolute left-1/2 top-full z-50 w-56 -translate-x-1/2 pt-3 opacity-0 transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
       <span className="block rounded-2xl border border-white/10 bg-ink-2 p-2 shadow-2xl">
        {learnLinks.map(l=>(<Link prefetch={false} key={l.href} href={l.href} className="block rounded-xl px-3.5 py-2.5 transition hover:bg-ink-3 hover:text-bone">{l.label}</Link>))}
       </span>
      </span>
     </span>
     {links.map(l=>(<Link key={l.href} href={l.href} className="transition hover:text-bone">{l.label}</Link>))}
     <Link href="/#creators" className="transition hover:text-bone">Creators</Link>
    </nav>
    <div className="hidden items-center gap-3 text-sm font-medium text-muted lg:flex">
     <ThemeSwitcher className="flex" />
     <ThemeToggle />
     <Link href="/#app" className="btn-gold whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-semibold">Get the app</Link>
    </div>
    <div className="flex items-center gap-2.5 lg:hidden">
     <ThemeToggle />
    <button type="button" onClick={()=>setOpen(v=>!v)} aria-expanded={open} aria-label={open?"Close menu":"Open menu"} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-white/15 bg-ink-2 text-bone transition hover:border-gold hover:text-gold lg:hidden">
     {open ? (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
     ) : (
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
     )}
    </button>
    </div>
   </div>
   <div className="flex justify-center pb-3 lg:hidden">
    <ThemeSwitcher className="flex" />
   </div>
   {open && (
    <div className="pb-5 lg:hidden">
     <nav aria-label="Menu" className="flex flex-col">
      {mobileLinks.map(l=>(
       <Link key={l.href+l.label} href={l.href} onClick={()=>setOpen(false)} className={`flex min-h-[52px] items-center border-b border-white/10 text-[17px] font-semibold transition hover:text-bone ${l.label==="Learn PSL"?"text-gold":"text-bone"}`}>{l.label}</Link>
      ))}
     </nav>
     <div className="mt-4">
      <StoreBadges />
     </div>
    </div>
   )}
  </div></header>);
}
