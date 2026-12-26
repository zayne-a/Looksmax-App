import Link from "next/link";

const ROWS: [string, string, string, string, string, string][] = [
  ["Core", "Harmony and proportions", "Thirds, spacing, taper and how every feature fits together", "Decides whether strong features read as one striking face or as competing parts", "Hair framing, beard shape and presentation that rebalance the whole", "/learn/facial-harmony"],
  ["Core", "Bone: jaw, cheekbones, chin", "Jaw width and taper, cheekbone height, chin projection, brow", "The foundation of the score and the hardest part to fake", "Leanness and debloating to reveal the bone you already have", "/learn/bone-mass"],
  ["Core", "Leanness and definition", "Facial fat, jaw edge, cheek hollow and visible definition", "Fat can imitate bone width; definition is what proves structure", "Fat loss, sleep, sodium and alcohol control in your protocols", "/learn/facial-leanness"],
  ["High", "Eye and brow area", "Eye spacing and tilt, brow shape, eyelids and under-eye support", "The first place people look, and where fatigue shows fastest", "Sleep, debloating, brow grooming and under-eye care", "/learn/eye-area"],
  ["High", "Skin", "Texture, redness, clarity, evenness and blemishes", "Even skin reads healthier and lets structure show without distraction", "A simple consistent routine, sun protection and sleep", "/learn/skin-quality"],
  ["High", "Side profile", "Chin, lips, nose and jaw read together as one profile", "Confirms or exposes what the front view hides, especially chin projection", "Posture, leanness and beard shaping; honest limits named by your coach", "/learn/front-vs-side-profile"],
  ["Supporting", "Hair and hairline framing", "Hairline shape, density, cut and how hair frames width and thirds", "The frame can rebalance face width and forehead height visually", "A cut for your face shape and hairline, plus hair health tasks", "/learn/hair-framing"],
  ["Supporting", "Nose and lips", "Width, length and projection against eyes, chin and each other", "Centre-face balance; excess in either direction distracts", "Presentation and photo honesty; structural limits explained, never sold", "/learn/nose-proportions"],
  ["Supporting", "Symmetry and presentation", "Left-right balance, expression, grooming and overall polish", "Gross asymmetry and poor presentation drag down stronger features", "Posture, sleep side, grooming and consistent daily presentation", "/learn/symmetry"],
];

const featureLinkClassName =
  "group inline rounded-sm underline decoration-gold/70 decoration-2 underline-offset-4 transition-colors hover:text-gold hover:decoration-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold";

function FeatureLink({ href, feature }: { href: string; feature: string }) {
  const words = feature.split(" ");
  const lastWord = words.pop();
  return (
    <Link href={href} className={featureLinkClassName}>
      {words.length > 0 ? `${words.join(" ")} ` : null}
      <span className="whitespace-nowrap">
        {lastWord}
        <span aria-hidden="true" className="ml-1 inline-block text-gold transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
          ↗
        </span>
      </span>
    </Link>
  );
}

export default function FeatureRanking() {
  return (
    <div>
      <div className="hidden overflow-hidden rounded-3xl border border-white/10 md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="bg-ink-3/60 text-bone">
              {["Tier", "Feature", "What the AI reads", "Why it moves PSL", "Maxing lever"].map((h) => (
                <th key={h} className="px-5 py-4 font-display text-base font-semibold">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([tier, feature, reads, why, lever, href]) => (
              <tr key={feature} className="border-t border-white/10 align-top">
                <td className="px-5 py-4"><span className="rounded-full border border-gold/40 px-2.5 py-1 text-xs font-bold text-gold">{tier}</span></td>
                <td className="px-5 py-4 font-semibold text-bone"><FeatureLink href={href} feature={feature} /></td>
                <td className="px-5 py-4 leading-relaxed text-muted">{reads}</td>
                <td className="px-5 py-4 leading-relaxed text-muted">{why}</td>
                <td className="px-5 py-4 leading-relaxed text-muted">{lever}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-4 md:hidden">
        {ROWS.map(([tier, feature, reads, why, lever, href]) => (
          <article key={feature} className="rounded-3xl border border-white/10 bg-ink-2 p-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-lg font-semibold"><FeatureLink href={href} feature={feature} /></h3>
              <span className="shrink-0 rounded-full border border-gold/40 px-2.5 py-1 text-xs font-bold text-gold">{tier}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted"><strong className="text-bone">AI reads:</strong> {reads}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted"><strong className="text-bone">Why it moves PSL:</strong> {why}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted"><strong className="text-bone">Maxing lever:</strong> {lever}</p>
          </article>
        ))}
      </div>
      <p className="mt-6 max-w-2xl leading-relaxed text-muted">
        Tiers are a guide, not a formula. Your personal biggest lever depends on your scan: a lean face with weak skin and a strong-boned face carrying fat need opposite work. That is why your coach ranks your fixable gaps from your own analysis, instead of handing everyone the same list.
      </p>
    </div>
  );
}
