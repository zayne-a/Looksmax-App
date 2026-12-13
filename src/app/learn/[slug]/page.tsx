import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LEARN, learnBySlug } from "@/lib/learn";
export function generateStaticParams(){ return LEARN.map(x=>({slug:x.slug})); }
export async function generateMetadata({params}:{params:Promise<{slug:string}>}):Promise<Metadata>{
 const {slug}=await params; const x=learnBySlug(slug); if(!x) return {};
 const description=x.definition.slice(0,155);
 return { title:`${x.title} explained | MewMax`, description, alternates:{canonical:`/learn/${x.slug}`},
  openGraph:{title:`${x.title} explained`,description,url:`/learn/${x.slug}`,type:"article"},
  twitter:{card:"summary_large_image",title:`${x.title} explained`,description} };
}
export default async function LearnPage({params}:{params:Promise<{slug:string}>}){
 const {slug}=await params; const x=learnBySlug(slug); if(!x) notFound();
 const related=x.related.map(learnBySlug).filter(Boolean);
 const jsonLd=[{"@context":"https://schema.org","@type":"Article",headline:`${x.title} explained`,description:x.definition,author:{"@type":"Organization",name:"MewMax"},publisher:{"@type":"Organization",name:"MewMax"}},
 {"@context":"https://schema.org","@type":"FAQPage",mainEntity:[{"@type":"Question",name:x.faq[0],acceptedAnswer:{"@type":"Answer",text:x.faq[1]}}]},
 {"@context":"https://schema.org","@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"Learn",item:"https://looksmax-app-ten.vercel.app/learn"},{"@type":"ListItem",position:2,name:x.title,item:`https://looksmax-app-ten.vercel.app/learn/${x.slug}`}]}];
 return(<article className="mx-auto max-w-3xl px-5 py-14 sm:px-8 lg:py-20">
  {jsonLd.map((j,i)=>(<script key={i} type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(j)}} />))}
  <nav aria-label="Breadcrumb" className="text-sm text-muted"><Link href="/learn" className="hover:text-bone">Learn</Link> <span aria-hidden>/</span> <span className="text-gold">{x.category}</span></nav>
  <h1 className="font-display mt-5 text-5xl font-semibold leading-[.95] tracking-tight sm:text-6xl">{x.title}</h1>
  <p className="mt-7 text-lg leading-relaxed text-bone/90">{x.definition}</p>
  <h2 className="font-display mt-12 text-2xl font-semibold">What actually matters</h2>
  <ul className="mt-5 space-y-3">{x.matters.map(m=>(<li key={m} className="flex gap-3 leading-relaxed text-muted"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />{m}</li>))}</ul>
  <h2 className="font-display mt-12 text-2xl font-semibold">What does not</h2>
  <p className="mt-4 leading-relaxed text-muted">{x.notMatters}</p>
  <h2 className="font-display mt-12 text-2xl font-semibold">{x.faq[0]}</h2>
  <p className="mt-4 leading-relaxed text-muted">{x.faq[1]}</p>
  <aside className="mt-12 rounded-3xl border border-gold/25 bg-ink-2 p-7">
   <h2 className="font-display text-2xl font-semibold">See it on your face</h2>
   <p className="mt-3 text-sm leading-relaxed text-muted">The MewMax AI analysis reads your face front and side, bone, harmony, leanness, skin, eyes and hair together, and gives one honest AI PSL score out of 8 with your Potential, free to see. Pro then unlocks your region breakdown, strengths, biggest lever and a daily plan built around your weakest signals, so you know exactly what to do today, when, and why. <Link className="font-bold text-gold" href="/how-the-scan-works">How the scan works</Link> and <Link className="font-bold text-gold" href="/how-the-scan-works#evidence">what the score is built on</Link>.</p>
   <Link href="/#app" className="btn-gold mt-6 inline-block rounded-full px-7 py-3.5 text-sm font-semibold tracking-wide">Get the app</Link>
  </aside>
  <h2 className="font-display mt-12 text-2xl font-semibold">Related</h2>
  <div className="mt-5 grid gap-3 sm:grid-cols-3">{related.map(r=>(<Link key={r!.slug} href={`/learn/${r!.slug}`} className="rounded-2xl border border-white/10 bg-ink-2 p-5 font-display font-semibold transition hover:border-gold/40 hover:text-gold">{r!.title}</Link>))}</div>
 </article>);
}
