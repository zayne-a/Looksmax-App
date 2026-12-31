import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // SEO redirects: old/guessed slugs found 404 in Search Console
  // (2026-12-25) permanently point at the correct live pages.
  async redirects() {
    return [
      { source: "/learn/what-is-psl", destination: "/learn/psl-scale", permanent: true },
      { source: "/learn/psl-score-meaning", destination: "/learn/psl-score", permanent: true },
      { source: "/learn/jawline-definition", destination: "/vault/jawline-definition", permanent: true },
      { source: "/guides/skincare", destination: "/guides/skincare-routine-basics", permanent: true },
      { source: "/guides/skincare-routine", destination: "/guides/skincare-routine-basics", permanent: true },
      { source: "/guides/mewing", destination: "/guides/mewing-guide", permanent: true },
      { source: "/guides/face-debloat", destination: "/guides/debloat-guide", permanent: true },
      {
        source: "/blog/mewmax-creator-programme-how-earning-works-duplicate-2",
        destination: "/blog/mewmax-creator-programme-how-earning-works",
        permanent: true,
      },
    ];
  },
  // Long-cache public static assets; hashed Next chunks already
  // cache immutably. Images/icon change rarely and are versioned
  // by filename when they do.
  async headers() {
    return [
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      // Baked public pages: CDN cache with stale revalidation.
      // Admin, kv2, portal, API and personalised routes are
      // deliberately absent and stay dynamic/no-store.
      ...["/", "/how-the-scan-works", "/learn/:path*", "/guides/:path*", "/calculators/:path*", "/vault/:path*", "/creator/:path*", "/about", "/contact", "/privacy", "/terms", "/cookies", "/why-us", "/why-ascend", "/worth-it"].map(
        (source) => ({
          source,
          headers: [
            {
              key: "Cache-Control",
              value: "public, s-maxage=3600, stale-while-revalidate=86400",
            },
          ],
        })
      ),
      {
        source: "/icon.svg",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
  images: { formats: ["image/avif", "image/webp"], remotePatterns: [{ protocol: "https", hostname: "media.mewmax.xyz" }, { protocol: "https", hostname: "*.r2.dev" }] },
  cacheComponents: true,
  // Static public site: full-route prefetch, not partial shells.
  // Partial mode left navigation-stage RSC fetches after click
  // and duplicate shell+per-link prefetches (measured 2026-12-25).
  partialPrefetching: false,
  experimental: {
    staleTimes: { dynamic: 30, static: 1800 },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
