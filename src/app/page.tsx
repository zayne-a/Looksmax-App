import Link from "next/link";
import { HOME_IMAGES } from "@/lib/home-images";
import { HERO_FACE } from "@/lib/hero-face";
import { FeatureCards } from "@/components/FeatureCards";

export const instant = false;

const creatorLinks: [string, string][] = [
  ["Creator templates", "/creator"],
  ["Ascend template", "/creator/ascend-template"],
  ["Ratings template", "/creator/ratings-template"],
  ["Clean ratings template", "/creator/clean-ratings-template"],
  ["Video examples", "/creator/video-examples"],
  ["Creator portal", "/portal"],
  ["Submit a video", "/portal/submit"],
  ["Offers", "/portal/offers"],
  ["Leaderboard", "/portal/leaderboard"],
  ["Referrals", "/portal/referrals"],
  ["Verification", "/portal/verification"],
  ["My videos", "/portal/videos"],
  ["Portal settings", "/portal/settings"],
];

const productLinks: [string, string][] = [
  ["How the AI scan works", "/how-the-scan-works"],
  ["Pricing", "/#app"],
  ["Creator templates", "/creator"],
  ["Creator portal", "/portal"],
  ["Guides", "/guides"],
  ["Toolbox and calculators", "/calculators"],
  ["The Vault glossary", "/vault"],
  ["Learn PSL", "/learn"],
  ["About", "/about"],
  ["Contact", "/contact"],
  ["Privacy", "/privacy"],
  ["Terms", "/terms"],
  ["Cookies", "/cookies"],
];


const DISCORD_PATH = "M20.317 4.37a19.79 19.79 0 00-4.885-1.515.074.074 0 00-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 00-5.487 0 12.64 12.64 0 00-.617-1.25.077.077 0 00-.079-.037A19.736 19.736 0 003.677 4.37a.07.07 0 00-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 00.031.056 19.9 19.9 0 005.993 3.03.078.078 0 00.084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 00-.041-.106 13.107 13.107 0 01-1.872-.892.077.077 0 01-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 01.077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 01.078.01c.12.099.246.198.373.292a.077.077 0 01-.006.128 12.3 12.3 0 01-1.873.891.077.077 0 00-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 00.084.028 19.84 19.84 0 006.002-3.03.077.077 0 00.032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 00-.031-.03zM8.02 15.331c-1.182 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.947 2.418-2.157 2.418z";

function DiscordIcon() {
  return (<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path fill="currentColor" d={DISCORD_PATH} /></svg>);
}
function VideoIcon() {
  return (<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="6" width="13" height="12" rx="3" /><path d="M15 10.5 22 7v10l-7-3.5" /><path d="M10 9.8v4.4L13.6 12z" fill="currentColor" stroke="none" /></svg>);
}
function UploadIcon() {
  return (<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 16V4" /><path d="m6.5 9.5 5.5-5.5 5.5 5.5" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>);
}
function WalletIcon() {
  return (<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2" /><path d="M3 7v10a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z" /><circle cx="16.5" cy="14" r="1.3" fill="currentColor" stroke="none" /></svg>);
}
function FaceScanIcon() {
  return (<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" /><circle cx="9" cy="10" r=".6" fill="currentColor" /><circle cx="15" cy="10" r=".6" fill="currentColor" /><path d="M9 15c.8.8 1.8 1.2 3 1.2s2.2-.4 3-1.2" /></svg>);
}
function BroccoliIcon() {
  return (<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path fill="currentColor" d="M12 2.5a3.4 3.4 0 0 1 3.3 2.6A3.8 3.8 0 0 1 19 8.6a3.6 3.6 0 0 1-2.2 3.4A3.4 3.4 0 0 1 13 14.6V21a1 1 0 0 1-1 1h-.2a1 1 0 0 1-1-1v-6.4A3.4 3.4 0 0 1 7 12a3.6 3.6 0 0 1-2.2-3.4A3.8 3.8 0 0 1 8.5 5.1 3.4 3.4 0 0 1 12 2.5z" opacity=".95" /><path fill="none" stroke="rgba(0,0,0,.25)" strokeWidth="1.4" strokeLinecap="round" d="M12 14.5V9M9.5 11.5 7.8 9M14.5 11.5 16.2 9" /></svg>);
}
function CalendarIcon() {
  return (<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4" /><path d="m9 16 2 2 4-4" /></svg>);
}

function StoreBadges() {
  return (
    <div className="stores">
      <span className="store">
        <svg viewBox="0 0 384 512" aria-hidden="true"><path fill="currentColor" d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" /></svg>
        <span><small>Coming soon on the</small><b>App Store</b></span>
      </span>
      <span className="store">
        <svg viewBox="0 0 512 512" aria-hidden="true"><path fill="#00d2ff" d="M96 32v448l256-224z" /><path fill="#ffe45c" d="M352 256 96 32l320 160z" opacity=".95" /><path fill="#ff6b5e" d="M352 256 96 480l320-160z" /></svg>
        <span><small>COMING SOON ON</small><b>Google Play</b></span>
      </span>
    </div>
  );
}


export default function Home() {
  return (
    <div className="home-v11">
      <section className="hero" id="download">
        <p className="eyebrow">AI PSL score + AI meal tracking</p>
        <h1>Meet MewMax<br /><span>Scan your face and food<br />with just a picture</span></h1>
        <p className="sub">Get your honest PSL score out of 8 and your potential from a photo, then track the meals that build the body behind the face. One daily plan joins both scans, in your own language.</p>
        <StoreBadges />
        <div className="stage">
          <div className="blob blob1" /><div className="blob blob2" />
          <div className="phonewrap left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="phone" src={HERO_FACE} alt="Mewmax Face Scan" />
            <span className="tag">Face scan</span>
            <span className="bracket tl" /><span className="bracket tr" /><span className="bracket bl" /><span className="bracket br" />
          </div>
          <div className="phonewrap center">
            <div className="resultphone">
              <div className="ascend">You Will Ascend By</div>
              <div className="ascenddate">January 23, 2027</div>
              <div className="overall">Overall</div>
              <div className="bigrings">
                <div className="bigring red"><b>4.3</b><small>PSL OF 8</small></div>
                <div className="bigring mint"><b>5.8</b><small>POTENTIAL</small></div>
              </div>
              <div className="scoregrid">
                <div><small>EYES</small><b>6.9 <span>Good</span></b><i style={{ "--w": "86%" } as React.CSSProperties} /></div>
                <div><small>MIDFACE</small><b>8 <span>Excellent</span></b><i style={{ "--w": "100%" } as React.CSSProperties} /></div>
                <div><small>LOWER THIRD</small><b>8 <span>Excellent</span></b><i style={{ "--w": "100%" } as React.CSSProperties} /></div>
                <div><small>UPPER THIRD</small><b>7 <span>Excellent</span></b><i style={{ "--w": "88%" } as React.CSSProperties} /></div>
              </div>
              <div className="planpill">Daily plan unlocked →</div>
            </div>
            <div className="float f1"><small>PSL</small><b>4.3</b><span>Potential 5.8</span></div>
            <div className="float f2">Example result</div>
          </div>
          <div className="phonewrap right">
            <div className="mealphone">
              <div className="mealhead">Meal scan <span>AI</span></div>
              <div className="mealphoto">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={HOME_IMAGES.mealPhoto} alt="Eggs and avocado toast meal" />
                <span className="mbracket tl" /><span className="mbracket tr" /><span className="mbracket bl" /><span className="mbracket br" />
                <span className="mealname">Eggs avocado toast</span>
              </div>
              <div className="mealstats">
                <div className="mkcal"><b>554</b><small>kcal</small></div>
                <div className="mprotein"><b>22g</b><small>protein</small></div>
                <div className="mcarbs"><b>40g</b><small>carbs</small></div>
                <div className="mfat"><b>34g</b><small>fat</small></div>
              </div>
              <div className="mealpill">Balanced meal · debloat check included</div>
            </div>
            <span className="tag coral">Food scan</span>
            <div className="float f3"><small>KCAL LEFT TODAY</small><b>1,813</b><span>Protein left today 118g</span></div>
          </div>
        </div>
      </section>

      <section className="creatorsec" id="creators">
        <h2>MewMax Creator Program</h2>
        <p className="sub">Partner with us to promote MewMax on TikTok and Instagram and earn money based on your video views.</p>
        <div className="steps darksteps">
          <div><div className="cicon"><DiscordIcon /></div><h3>1. Join Discord</h3><p>Join the MewMax Creator Discord to learn everything you need to get started</p><a className="discord" href="https://discord.gg/HnRdpkwNQ2">discord.gg/HnRdpkwNQ2 →</a></div>
          <div><div className="cicon"><VideoIcon /></div><h3>2. Create</h3><p>Make TikTok or Instagram videos promoting MewMax with our templates and examples</p></div>
          <div><div className="cicon"><UploadIcon /></div><h3>3. Submit</h3><p>Link your TikTok or Instagram and submit videos through our portal</p></div>
          <div><div className="cicon"><WalletIcon /></div><h3>4. Earn</h3><p>Get paid monthly based on your verified view counts</p></div>
        </div>
        <div className="cta"><Link className="btn portalbtn" href="/portal">Go To Creator Portal</Link></div>
        <div className="pills darkpills">
          {creatorLinks.map(([label, href]) => <Link key={href} className="pill" href={href}>{label}</Link>)}
        </div>
      </section>

      <section>
        <p className="eyebrow">Two scans. One motive.</p>
        <h2>What does MewMax include?</h2>
        <div className="grid3">
          <article><div className="icon"><FaceScanIcon /></div><h3>PSL face scan</h3><p>Front and side photo. Bone, harmony, leanness, skin, eyes and hair judged harshly. Score out of 8, potential above it, no inflated floor.</p><Link href="/how-the-scan-works">How the AI scan works →</Link></article>
          <article><div className="icon coral"><BroccoliIcon /></div><h3>Food scan</h3><p>Snap a meal, label or barcode. Calories, protein, carbs, fat and fibre, with portion confidence you can edit.</p><Link href="/calculators">Toolbox and calculators →</Link></article>
          <article><div className="icon yellow"><CalendarIcon /></div><h3>Daily plan</h3><p>The scan is the temptation. The plan is why you stay: ranked tasks, routine, coach, progress rescans and meal targets.</p><Link href="/guides">Read the guides →</Link></article>
        </div>
      </section>

      <section className="band">
        <p className="eyebrow">Why choose MewMax?</p>
        <h2>Honest score.<br />Real next step.</h2>
        <div className="grid3">
          <article><h3>Free score stays true</h3><p>Never deliberately weakened. Pro unlocks the full breakdown, regions, meal tracking, coach and history. No fake numbers.</p></article>
          <article><h3>Food serves the face</h3><p>Protein, calories and consistency stop being separate apps. Your meals feed the same plan as your face goals.</p></article>
          <article><h3>Built to return to</h3><p>Routine, coach, community and rescans turn one score into daily action instead of a screenshot you forget.</p></article>
        </div>
      </section>

      <section id="app">
        <p className="eyebrow">One app. Both scans.</p>
        <h2>Why pay for two apps?</h2>
        <p className="sub narrow">Face apps stop at your face. Food apps stop at your plate. MewMax joins both, then turns them into one daily plan.</p>
        <div className="compare">
          <div className="crow head"><span /><span>Face only app</span><span>Food only app</span><span className="us">MewMax</span></div>
          <div className="crow"><span className="feature">PSL face scan and Potential</span><span data-label="Face only" className="yes">✓</span><span data-label="Food only" className="no">✕</span><span data-label="MewMax" className="yes us">✓</span></div>
          <div className="crow"><span className="feature">Food scan, calories and macros</span><span data-label="Face only" className="no">✕</span><span data-label="Food only" className="yes">✓</span><span data-label="MewMax" className="yes us">✓</span></div>
          <div className="crow"><span className="feature">Daily plan, routine and coach</span><span data-label="Face only">Partial</span><span data-label="Food only">Partial</span><span data-label="MewMax" className="yes us">✓ Both</span></div>
          <div className="crow"><span className="feature">Coach remembers your answers, editable by you</span><span data-label="Face only">Not shown</span><span data-label="Food only">Not shown</span><span data-label="MewMax" className="yes us">✓</span></div>
          <div className="crow"><span className="feature">Guides, Learn and Vault</span><span data-label="Face only" className="no">✕</span><span data-label="Food only" className="no">✕</span><span data-label="MewMax" className="yes us">✓</span></div>
          <div className="crow price"><span className="feature">Monthly</span><span data-label="Face only"><b>$9.99 / month</b><br />commonly</span><span data-label="Food only"><b>$9.99 / month</b><br />commonly</span><span data-label="MewMax" className="us"><b>$4.99 / month</b><br />both scans, Coach and editable memory</span></div>
          <div className="crow price"><span className="feature">Yearly</span><span data-label="Face only">Yearly offers<br /><b>$19.99 to $29.99</b></span><span data-label="Food only">Yearly offers<br /><b>$19.99 to $39.99</b><br />commonly $29.99</span><span data-label="MewMax" className="us"><b>$29.99 / year</b><br />both scans, daily plan, Coach and editable memory</span></div>
          <div className="crow"><span className="feature">Free before paying</span><span data-label="Face only">Free download. Full analysis requires subscription.</span><span data-label="Food only">Free download. Food scan results require subscription.</span><span data-label="MewMax" className="us">Free true PSL and Potential, Coach review naming your real cause, Guides, Learn and Vault.</span></div>
        </div>
        <p className="compare-note">Two separate apps commonly cost $19.98 a month or $49.98 a year, using the lowest listed face yearly offer plus the common food yearly price. US App Store offers checked 26 Dec 2026. Prices vary by offer and region. Local pricing in app.</p>
      </section>

      <section className="featuresec">
        <p className="eyebrow">Everything inside</p>
        <h2>All of MewMax, flashing in front of you</h2>
        <p className="sub narrow">Face, food, coach, routine, guides and community. One app, every weapon pointed at the same ascension.</p>
        <FeatureCards />
        <StoreBadges />
      </section>

      <section className="band">
        <p className="eyebrow">Learn everything</p>
        <h2>Guides, Vault, Toolbox.</h2>
        <p className="sub narrow">Nothing removed. Every existing MewMax page stays linked below, presented as simple pills instead of clutter.</p>
        <div className="pills big">
          {productLinks.map(([label, href]) => <Link key={href + label} className="pill" href={href}>{label}</Link>)}
        </div>
      </section>

      <section className="faqsec">
        <p className="eyebrow">Frequently asked questions</p>
        <h2>The questions support hears most.</h2>
        <div className="faq">
          <details><summary>Is the free PSL score real?</summary><p>Yes. The free score is true and never deliberately weakened. Pro adds depth: full breakdown, regions, meal tracking, coach and history.</p></details>
          <details><summary>How does food scanning work?</summary><p>Photo, label, barcode or manual entry. Portions show confidence and stay editable, so you can correct grams before saving.</p></details>
          <details><summary>How do I restore Pro?</summary><p>Restore from the same Apple ID or Google Play account used to buy. Pro belongs to your store account.</p></details>
          <details><summary>Can creators earn?</summary><p>Yes, through the creator portal after verified views. Terms and exact rates live in the portal. Never pay to apply.</p></details>
          <details><summary>How many languages is MewMax available in?</summary><p>MewMax is available in 28 languages. Pick yours in Settings and Max coach replies in your selected language.</p></details>
          <details><summary>Is this medical advice?</summary><p>No. Ratings are AI estimates and aesthetic guidance only, not medical advice.</p></details>
        </div>
        <p className="sub narrow"><Link href="/faq">Read the full FAQ →</Link></p>
      </section>

      <section className="final">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="" />
        <h2>Your face. Your food.<br />Your ascent.</h2>
        <StoreBadges />
      </section>
    </div>
  );
}
