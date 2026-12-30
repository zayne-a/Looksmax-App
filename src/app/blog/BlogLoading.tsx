import { Eyebrow } from "@/components/ui";
import BrandLoading from "@/components/BrandLoading";

/**
 * Instant blog shell. Shown during navigation and while the
 * category search param resolves, so the route never presents
 * as a blank black screen. Header copy matches the real page;
 * chips and cards are themed skeletons in the same layout.
 */
export default function BlogLoading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6" aria-busy="true">
      <BrandLoading label="Loading the MewMax blog…" compact />
      <div className="mt-8"><Eyebrow>The MewMax Blog</Eyebrow></div>
      <h1 className="font-display mt-3 max-w-2xl text-4xl font-extrabold tracking-tight text-bone sm:text-5xl">
        How it actually works.{" "}
        <span className="text-gold">Explained properly.</span>
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
        Guides on face scanning, meal tracking, the AI Coach, community,
        creator earning and the PSL scale. Real app images, honest
        numbers, no invented proof.
      </p>
      <div className="mt-5 flex flex-wrap gap-2" aria-hidden="true">
        {[112, 96, 128, 88, 104].map((w) => (
          <span
            key={w}
            className="h-10 animate-pulse rounded-full border border-white/10 bg-ink-2"
            style={{ width: w }}
          />
        ))}
      </div>
      <div className="mt-12 grid gap-5 sm:grid-cols-2" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="overflow-hidden rounded-[var(--theme-radius)] border border-white/10 bg-ink-2"
          >
            <div className="aspect-[40/21] w-full animate-pulse bg-ink-3" />
            <div className="space-y-3 p-5">
              <div className="h-3 w-1/3 animate-pulse rounded-full bg-ink-3" />
              <div className="h-6 w-4/5 animate-pulse rounded-full bg-ink-3" />
              <div className="h-4 w-full animate-pulse rounded-full bg-ink-3" />
              <div className="h-4 w-2/3 animate-pulse rounded-full bg-ink-3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
