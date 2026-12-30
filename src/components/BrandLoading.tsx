/**
 * Branded loading state: real MewMax split logo plus name, never a
 * blank screen. Used by admin and blog loading shells.
 */
export default function BrandLoading({
  label = "Loading MewMax…",
  compact = false,
}: {
  label?: string;
  compact?: boolean;
}) {
  return (
    <div
      className={`flex items-center gap-4 ${compact ? "" : "justify-center py-16"}`}
      role="status"
      aria-busy="true"
      aria-label={label}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/logo.svg"
        alt="MewMax split logo"
        width={compact ? 44 : 64}
        height={compact ? 44 : 64}
        className={`${compact ? "h-11 w-11" : "h-16 w-16"} animate-pulse rounded-2xl`}
      />
      <span className="leading-tight">
        <span className={`block font-display font-extrabold tracking-tight text-bone ${compact ? "text-xl" : "text-3xl"}`}>
          MewMax
        </span>
        <span className="mt-1 block text-sm font-semibold text-zinc-400">{label}</span>
      </span>
    </div>
  );
}
