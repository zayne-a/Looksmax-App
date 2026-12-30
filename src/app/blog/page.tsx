// Blog index. Featured latest
// post, category chips, card grid, internal links to guides/learn/creator.
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { Card, Eyebrow } from "@/components/ui";
import BlogLoading from "./BlogLoading";
import { BLOG_CATEGORIES } from "@/lib/blog";
import { publicBlogPosts } from "@/lib/blog-store";
import { SITE_URL } from "@/lib/site-url";

export const metadata = {
  title: "Blog — MewMax",
  description:
    "Guides on face scanning, meal tracking, the AI Coach, community, creator earning and the PSL scale. Real app images, honest numbers, no invented proof.",
  alternates: {
    canonical: "/blog",
    types: { "application/rss+xml": "/blog/feed.xml" },
  },
  openGraph: {
    url: "/blog",
    title: "Blog — MewMax",
    description:
      "How the scans, coach, community and creator programme actually work, explained in detail.",
    type: "website",
  },
};

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

const catSlug = (c: string) =>
  c.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default function BlogPage(props: {
  searchParams: Promise<{ category?: string }>;
}) {
  return (
    <Suspense fallback={<BlogLoading />}>
      <BlogIndex {...props} />
    </Suspense>
  );
}


async function BlogIndex({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  await connection();
  const BLOG_POSTS = await publicBlogPosts();
  const { category } = await searchParams;
  const active = BLOG_CATEGORIES.find((c) => catSlug(c) === category);
  const visible = active
    ? BLOG_POSTS.filter((p) => p.category === active)
    : BLOG_POSTS;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${SITE_URL}/blog#blog`,
    url: `${SITE_URL}/blog`,
    name: "MewMax Blog",
    description: metadata.description,
    publisher: { "@id": `${SITE_URL}/#organization` },
    blogPost: BLOG_POSTS.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      url: `${SITE_URL}/blog/${p.slug}`,
      datePublished: p.date,
    })),
  };
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div>
        <Eyebrow>The MewMax Blog</Eyebrow>
        <h1 className="font-display mt-3 max-w-2xl text-4xl font-extrabold tracking-tight text-bone sm:text-5xl">
          How it actually works.{" "}
          <span className="text-gold">Explained properly.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          Guides on face scanning, meal tracking, the AI Coach, community,
          creator earning and the PSL scale. Real app images, honest
          numbers, no invented proof.
        </p>
        <nav aria-label="Blog categories" className="mt-5 flex flex-wrap gap-2">
          {active ? (
            <Link
              href="/blog"
              className="rounded-full border border-white/12 px-4 py-2 text-sm font-bold text-muted transition hover:border-gold/40 hover:text-gold-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              All posts
            </Link>
          ) : null}
          {BLOG_CATEGORIES.map((c) => {
            const inCat = BLOG_POSTS.filter((p) => p.category === c);
            const href =
              inCat.length === 1
                ? `/blog/${inCat[0].slug}`
                : `/blog?category=${catSlug(c)}`;
            const isActive = active === c;
            return (
              <Link
                key={c}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "rounded-full border border-gold bg-gold px-4 py-2 text-sm font-bold text-ink transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                    : "rounded-full border border-white/12 px-4 py-2 text-sm font-bold text-muted transition hover:border-gold/40 hover:text-gold-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                }
              >
                {c}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-12 grid gap-5 sm:grid-cols-2">
        {visible.map((p, i) => (
          <div key={p.slug} className="h-full">
            <Link href={`/blog/${p.slug}`} className="group block h-full">
              <Card className="flex h-full flex-col overflow-hidden !p-0 transition group-hover:border-gold/40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.hero}
                  alt={p.heroAlt}
                  className="aspect-[40/21] w-full object-cover object-center"
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "auto"}
                  decoding="async"
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-3 text-[11px] font-bold uppercase tracking-[0.18em]">
                    <span className="text-gold">
                      {i === 0 && !active ? `Latest · ${p.category}` : p.category}
                    </span>
                    <span className="shrink-0 text-muted/70">{fmt(p.date)}</span>
                  </div>
                  <h2 className="font-display mt-3 line-clamp-2 text-xl font-extrabold leading-snug text-bone">
                    {p.title}
                  </h2>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
                    {p.description}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-5 text-sm">
                    <span className="font-bold text-gold-soft">Read the post →</span>
                    <span className="text-muted/70">{p.readMins} min read</span>
                  </div>
                </div>
              </Card>
            </Link>
          </div>
        ))}
      </div>

      <div className="mt-14">
        <Card glow className="text-center">
          <h2 className="font-display text-2xl font-extrabold text-bone">
            Scan your face. Scan your food. Ascend daily.
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted">
            The blog explains the system. The app runs it on your face, your
            meals and your day.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/#app"
              className="rounded-full bg-gold px-7 py-3 text-sm font-extrabold text-ink transition hover:brightness-110"
            >
              Get the app
            </Link>
            <Link
              href="/guides"
              className="rounded-full border border-white/15 px-7 py-3 text-sm font-bold text-bone transition hover:border-gold/40"
            >
              Read the guides
            </Link>
            <Link
              href="/learn"
              className="rounded-full border border-white/15 px-7 py-3 text-sm font-bold text-bone transition hover:border-gold/40"
            >
              Learn PSL
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
