// Blog index: detailed posts every few days to weekly. Featured latest
// post, category chips, card grid, internal links to guides/learn/creator.
import Link from "next/link";
import { Card, Eyebrow } from "@/components/ui";
import { RevealLite as Reveal } from "@/components/RevealLite";
import { BLOG_POSTS, BLOG_CATEGORIES } from "@/lib/blog";
import { SITE_URL } from "@/lib/site-url";

export const metadata = {
  title: "Blog — MewMax",
  description:
    "Detailed MewMax writing on AI meal scanning, macro tracking, the AI coach, community challenges, creator earning and PSL. One careful post every few days, real app images, no invented numbers.",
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

export default function BlogPage() {
  const [featured, ...rest] = BLOG_POSTS;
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
      <Reveal>
        <Eyebrow>The MewMax Blog</Eyebrow>
        <h1 className="font-display mt-3 max-w-2xl text-4xl font-extrabold tracking-tight text-bone sm:text-5xl">
          How it actually works.{" "}
          <span className="text-gold">Explained properly.</span>
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
          One detailed post every few days: meal scanning, macro tracking,
          the AI coach, community, creator earning and the PSL scale. Real
          app images, honest numbers, no invented proof.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {BLOG_CATEGORIES.map((c) => (
            <span
              key={c}
              className="rounded-full border border-white/12 px-4 py-2 text-sm font-bold text-muted"
            >
              {c}
            </span>
          ))}
          <a
            href="/blog/feed.xml"
            className="rounded-full border border-white/12 px-4 py-2 text-sm font-bold text-muted transition hover:border-gold/40 hover:text-gold-soft"
          >
            RSS feed
          </a>
        </div>
      </Reveal>

      {featured ? (
        <Reveal delay={0.05} className="mt-12">
          <Link href={`/blog/${featured.slug}`} className="group block">
            <Card className="overflow-hidden p-0 transition group-hover:border-gold/40 sm:p-0">
              <div className="grid sm:grid-cols-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={featured.hero}
                  alt={featured.heroAlt}
                  className="h-64 w-full object-cover sm:h-full"
                  loading="eager"
                />
                <div className="p-6 sm:p-8">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold">
                    Latest · {featured.category} · {featured.readMins} min read
                  </p>
                  <h2 className="font-display mt-3 text-2xl font-extrabold leading-snug text-bone sm:text-3xl">
                    {featured.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    {featured.description}
                  </p>
                  <p className="mt-4 text-sm font-bold text-gold-soft">
                    Read the post →
                  </p>
                  <p className="mt-2 text-xs text-muted/70">
                    {fmt(featured.date)}
                  </p>
                </div>
              </div>
            </Card>
          </Link>
        </Reveal>
      ) : null}

      {rest.length ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {rest.map((p) => (
            <Reveal key={p.slug}>
              <Link href={`/blog/${p.slug}`} className="group block h-full">
                <Card className="h-full overflow-hidden p-0 transition group-hover:border-gold/40 sm:p-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.hero}
                    alt={p.heroAlt}
                    className="h-44 w-full object-cover"
                    loading="lazy"
                  />
                  <div className="p-5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold">
                      {p.category} · {p.readMins} min read · {fmt(p.date)}
                    </p>
                    <h2 className="font-display mt-2 text-xl font-extrabold leading-snug text-bone">
                      {p.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      {p.description}
                    </p>
                    <p className="mt-3 text-sm font-bold text-gold-soft">
                      Read the post →
                    </p>
                  </div>
                </Card>
              </Link>
            </Reveal>
          ))}
        </div>
      ) : null}

      <Reveal delay={0.1} className="mt-14">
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
      </Reveal>
    </div>
  );
}
