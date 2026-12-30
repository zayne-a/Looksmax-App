// Blog post template: canonical, OG/Twitter, BlogPosting + FAQ + breadcrumb
// schema, hero image, block renderer, FAQ, related posts, internal links.
import Link from "next/link";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Card, Eyebrow } from "@/components/ui";
import { RevealLite as Reveal } from "@/components/RevealLite";
import { BLOG_POSTS, type BlogBlock } from "@/lib/blog";
import { publicBlogPost, publicBlogPosts } from "@/lib/blog-store";
import { SITE_URL } from "@/lib/site-url";


export function generateStaticParams() {
  return BLOG_POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await connection();
  const post = await publicBlogPost(slug);
  if (!post) return { title: "Blog — MewMax" };
  const url = `/blog/${post.slug}`;
  return {
    title: `${post.title} — MewMax Blog`,
    description: post.description,
    keywords: post.keywords,
    alternates: {
      canonical: url,
      types: { "application/rss+xml": "/blog/feed.xml" },
    },
    openGraph: {
      url,
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      section: post.category,
      tags: post.keywords,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
    },
  };
}

const fmt = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

function Block({ block }: { block: BlogBlock }) {
  switch (block.type) {
    case "h2":
      return (
        <h2 className="font-display mt-10 text-2xl font-extrabold tracking-tight text-bone sm:text-3xl">
          {block.text}
        </h2>
      );
    case "p":
      return (
        <p className="mt-4 text-base leading-[1.85] text-muted">{block.text}</p>
      );
    case "list":
      return (
        <ul className="mt-4 space-y-2.5">
          {block.items.map((item) => (
            <li
              key={item}
              className="flex gap-3 text-base leading-relaxed text-muted"
            >
              <span aria-hidden="true" className="mt-1 text-gold">▸</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "steps":
      return (
        <ol className="mt-5 space-y-4">
          {block.items.map(([title, text], i) => (
            <li key={title} className="flex gap-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold text-sm font-extrabold text-ink">
                {i + 1}
              </span>
              <div>
                <p className="font-display text-lg font-extrabold text-bone">
                  {title}
                </p>
                <p className="mt-1 text-base leading-relaxed text-muted">
                  {text}
                </p>
              </div>
            </li>
          ))}
        </ol>
      );
    case "table":
      return (
        <div className="mt-5 overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 bg-white/5">
                {block.head.map((h) => (
                  <th key={h} className="px-4 py-3 font-bold text-bone">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join("|")} className="border-b border-white/5">
                  {row.map((cell, i) => (
                    <td
                      key={cell}
                      className={`px-4 py-3 leading-relaxed ${i === 0 ? "font-bold text-bone" : "text-muted"}`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "image":
      return (
        <figure className="mt-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={block.src}
            alt={block.alt}
            loading="lazy"
            className={
              block.phone
                ? "mx-auto w-full max-w-[340px] rounded-[28px] border border-white/12 shadow-2xl"
                : "w-full rounded-3xl border border-white/10"
            }
          />
          <figcaption className="mx-auto mt-3 max-w-lg text-center text-sm leading-relaxed text-muted/80">
            {block.caption}
          </figcaption>
        </figure>
      );
    case "callout":
      return (
        <Card glow className="mt-8">
          <p className="font-display text-lg font-extrabold text-bone">
            {block.title}
          </p>
          <p className="mt-2 text-base leading-relaxed text-muted">
            {block.text}
          </p>
        </Card>
      );
  }
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await connection();
  const post = await publicBlogPost(slug);
  if (!post) notFound();
  const related = (await publicBlogPosts()).filter((p) => p.slug !== post.slug).slice(0, 2);
  const url = `${SITE_URL}/blog/${post.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#post`,
        headline: post.title,
        description: post.description,
        url,
        mainEntityOfPage: url,
        datePublished: post.date,
        dateModified: post.updated ?? post.date,
        articleSection: post.category,
        keywords: post.keywords.join(", "),
        inLanguage: "en-GB",
        author: { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
        isPartOf: { "@id": `${SITE_URL}/blog#blog` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE_URL}/blog` },
          { "@type": "ListItem", position: 3, name: post.title, item: url },
        ],
      },
      ...(post.faq.length
        ? [
            {
              "@type": "FAQPage",
              mainEntity: post.faq.map(([q, a]) => ({
                "@type": "Question",
                name: q,
                acceptedAnswer: { "@type": "Answer", text: a },
              })),
            },
          ]
        : []),
    ],
  };
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Reveal>
        <Link
          href="/blog"
          className="text-sm font-bold text-gold-soft hover:text-gold"
        >
          ← All posts
        </Link>
        <div className="mt-6">
          <Eyebrow>
            {post.category} · {post.readMins} min read · {fmt(post.date)}
          </Eyebrow>
        </div>
        <h1 className="font-display mt-3 text-4xl font-extrabold tracking-tight text-bone sm:text-5xl">
          {post.title}
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-muted">
          {post.description}
        </p>
        <figure className="mt-8">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={post.hero}
            alt={post.heroAlt}
            loading="eager"
            className="w-full rounded-3xl border border-white/10"
          />
        </figure>
      </Reveal>

      <Reveal delay={0.05}>
        {post.blocks.map((block, i) => (
          <Block key={i} block={block} />
        ))}
      </Reveal>

      {post.faq.length ? (
        <Reveal delay={0.05} className="mt-12">
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-bone sm:text-3xl">
            Questions, answered plainly
          </h2>
          <div className="mt-5 space-y-4">
            {post.faq.map(([q, a]) => (
              <Card key={q}>
                <h3 className="font-display text-lg font-extrabold text-bone">
                  {q}
                </h3>
                <p className="mt-2 text-base leading-relaxed text-muted">{a}</p>
              </Card>
            ))}
          </div>
        </Reveal>
      ) : null}

      <Reveal delay={0.08} className="mt-12">
        <Card glow className="text-center">
          <h2 className="font-display text-2xl font-extrabold text-bone">
            Your face, your food, one plan.
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted">
            Get your PSL score out of 8 and Potential, track the meals that
            move it, and let the coach build tomorrow from both.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/#app"
              className="rounded-full bg-gold px-7 py-3 text-sm font-extrabold text-ink transition hover:brightness-110"
            >
              Get the app
            </Link>
            <Link
              href="/how-the-scan-works"
              className="rounded-full border border-white/15 px-7 py-3 text-sm font-bold text-bone transition hover:border-gold/40"
            >
              How the scan works
            </Link>
            <Link
              href="/guides"
              className="rounded-full border border-white/15 px-7 py-3 text-sm font-bold text-bone transition hover:border-gold/40"
            >
              Guides
            </Link>
          </div>
        </Card>
      </Reveal>

      {related.length ? (
        <Reveal delay={0.1} className="mt-12">
          <h2 className="font-display text-2xl font-extrabold text-bone">
            Keep reading
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {related.map((p) => (
              <Link key={p.slug} href={`/blog/${p.slug}`} className="group">
                <Card className="h-full transition group-hover:border-gold/40">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gold">
                    {p.category} · {p.readMins} min read
                  </p>
                  <h3 className="font-display mt-2 text-xl font-extrabold leading-snug text-bone">
                    {p.title}
                  </h3>
                  <p className="mt-3 text-sm font-bold text-gold-soft">
                    Read the post →
                  </p>
                </Card>
              </Link>
            ))}
          </div>
        </Reveal>
      ) : null}
    </article>
  );
}
