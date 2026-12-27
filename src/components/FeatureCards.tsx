import Link from "next/link";
import { HOME_IMAGES } from "@/lib/home-images";

/* Custom extravagant feature card visuals, ported faithfully from the
   preview Zayne approved on 2026-12-25. Meal maths reconciles:
   22g protein, 40g carbs, 34g fat = 554 kcal. */
export function FeatureCards() {
  return (
    <div className="fgrid">
<Link className="fcard" href="/how-the-scan-works"><div className="fxvis">
<img className="fxphoto fxface" src={HOME_IMAGES.faceScan} alt="" /><div className="fxshade"></div><i className="fxbr fxtl"></i><i className="fxbr fxtr"></i><i className="fxbr fxbl"></i><i className="fxbr fxbrr"></i>
<span className="fxtag">AI FACE SCAN</span>
<span className="fxchip" style={{top: "52px", right: "14px"}}>PSL <b>5.6</b> / 8</span>
<span className="fxchip" style={{top: "98px", right: "14px"}}>Potential <span className="fxy">5.8</span></span>
<div className="fxbars">
<div className="fxbar">Eyes<i><u style={{width: "86%"}}></u></i>6.9</div>
<div className="fxbar">Midface<i><u style={{width: "100%"}}></u></i>8.0</div>
<div className="fxbar">Thirds<i><u style={{width: "92%"}}></u></i>7.4</div>
</div><span className="fxex">Example result</span></div>
<h3>AI Face Scan</h3><p>Front and side scan. PSL out of 8, Potential, eyes, midface and thirds.</p></Link>
<Link className="fcard" href="/blog/how-ai-meal-scanning-works"><div className="fxvis">
<img className="fxphoto" src={HOME_IMAGES.mealPhoto} alt="" /><div className="fxshade"></div><i className="fxbr fxtl"></i><i className="fxbr fxtr"></i><i className="fxbr fxbl"></i><i className="fxbr fxbrr"></i>
<span className="fxtag">MEAL SCAN</span>
<div className="fxring"><div><b>554</b><span>KCAL</span></div></div>
<span className="fxchip" style={{top: "170px", right: "14px"}}>Sodium <span className="fxc">debloat check</span></span>
<div className="fxmacros">
<div className="fxmacro fxmint"><b>22g</b><span>Protein</span></div>
<div className="fxmacro fxyel"><b>40g</b><span>Carbs</span></div>
<div className="fxmacro fxcor"><b>34g</b><span>Fat</span></div>
</div><span className="fxex">Example meal</span></div>
<h3>Meal Scan</h3><p>Snap your plate. Calories, macros and debloat check in seconds.</p></Link>
<Link className="fcard" href="/blog/how-ai-coach-works"><div className="fxvis">
<div className="fxglow" style={{width: "220px", height: "220px", background: "#1d7a4d", right: "-60px", top: "-60px"}}></div>
<div className="fxchat">
<div className="fxmaxhead"><img src="/logo.svg" alt="" /><div><b>Coach</b><span>Reads your scans and meals</span></div></div>
<div className="fxbubble fxme">Why is my jaw hiding?</div>
<div className="fxbubble fxmax">Sodium ran high yesterday and sleep was short. Tonight: low sodium dinner, water, lights out on time.</div>
<div className="fxlevers"><span className="fxlever fxm">Jaw lever</span><span className="fxlever">Skin lever</span></div>
</div></div>
<h3>AI Coach</h3><p>Coach reads your scans and meals, then tells you the next move.</p></Link>
<Link className="fcard" href="/guides"><div className="fxvis">
<div className="fxglow" style={{width: "200px", height: "200px", background: "#8a6d1d", left: "-70px", bottom: "-70px"}}></div>
<div className="fxweek"><span className="fxday fxdone">M</span><span className="fxday fxdone">T</span><span className="fxday fxdone">W</span><span className="fxday fxtoday">T</span><span className="fxday">F</span><span className="fxday">S</span><span className="fxday">S</span></div>
<div className="fxtasks">
<div className="fxtask"><span className="fxtick">&#10003;</span>Mewing posture set<small>Done</small></div>
<div className="fxtask"><span className="fxtick">&#10003;</span>Protein target hit<small>Done</small></div>
<div className="fxtask"><span className="fxtick fxopen">!</span>Skincare tonight<small>9 PM</small></div>
</div>
<span className="fxchip" style={{bottom: "18px", left: "18px"}}>&#128293; Streak alive</span>
<span className="fxex">Example day</span></div>
<h3>Daily Routine</h3><p>Your personalised plan for today. Tick it off, ascend daily.</p></Link>
<Link className="fcard" href="/guides"><div className="fxvis">
<div className="fxglow" style={{width: "210px", height: "210px", background: "#1d7a4d", left: "-60px", top: "-60px"}}></div>
<div className="fxfan">
<div className="fxpcard" style={{top: "36px", transform: "translateX(-58%) rotate(-6deg)"}}><b>Hair Protocol</b><span>Density care</span><i><u style={{width: "45%", background: "#ff8a70"}}></u></i></div>
<div className="fxpcard" style={{top: "128px", transform: "translateX(-42%) rotate(5deg)"}}><b>Skin Protocol</b><span>Clear, even, glowing</span><i><u style={{width: "68%", background: "#ffd84d"}}></u></i></div>
<div className="fxpcard" style={{top: "222px", transform: "translateX(-50%)"}}><b>Jaw Protocol</b><span>Debloat, posture, definition</span><i><u style={{width: "82%", background: "#5ee8b0"}}></u></i></div>
</div></div>
<h3>Guides</h3><p>Step by step protocols for every weak point your scan finds.</p></Link>
<Link className="fcard" href="/#app"><div className="fxvis">
<div className="fxglow" style={{width: "200px", height: "200px", background: "#14532d", right: "-60px", bottom: "-60px"}}></div>
<div className="fxtabs"><span className="fxtab fxon">Challenges</span><span className="fxtab">Forum</span><span className="fxtab">Knowledge</span></div>
<div className="fxclimb">
<div className="fxcrow"><span className="fxava" style={{background: "#5ee8b0"}}>&#8593;</span>7 day debloat<small>Joined</small></div>
<div className="fxcrow"><span className="fxava" style={{background: "#ffd84d"}}>&#8593;</span>Skin reset<small>Climbing</small></div>
<div className="fxcrow"><span className="fxava" style={{background: "#ff8a70"}}>&#8593;</span>Posture streak<small>Climbing</small></div>
</div>
<span className="fxchip" style={{bottom: "18px", left: "18px"}}>Same climb, <b>together</b></span></div>
<h3>Community</h3><p>Challenges and people on the same climb. No fake counts.</p></Link>
<Link className="fcard" href="/learn"><div className="fxvis fxlearnface">
<img src="/images/media-generation-hero-model-0-40750a29-43ef-42da-a6ba-24f6d19307b4.webp" alt="Front face with facial structure landmarks" />
<div className="fxlearnshade"></div>
<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
<line x1="45" y1="16" x2="45" y2="93" stroke="rgba(234,255,241,.35)" strokeWidth=".35" strokeDasharray="1.6 1.6" vectorEffect="non-scaling-stroke" />
<line x1="14" y1="29" x2="76" y2="29" stroke="#35c47c" strokeWidth=".45" strokeDasharray="2.4 1.8" opacity=".9" />
<line x1="14" y1="43.5" x2="76" y2="43.5" stroke="#35c47c" strokeWidth=".45" strokeDasharray="2.4 1.8" opacity=".9" />
<line x1="14" y1="64" x2="76" y2="64" stroke="#ffd84d" strokeWidth=".45" strokeDasharray="2.4 1.8" opacity=".95" />
<line x1="14" y1="88.5" x2="76" y2="88.5" stroke="#ff7a66" strokeWidth=".45" strokeDasharray="2.4 1.8" opacity=".95" />
<path d="M79 29 H82 V43.5 H79" fill="none" stroke="#35c47c" strokeWidth=".5" />
<path d="M79 43.5 H82 V64 H79" fill="none" stroke="#ffd84d" strokeWidth=".5" />
<path d="M79 64 H82 V88.5 H79" fill="none" stroke="#ff7a66" strokeWidth=".5" />
<line x1="40.5" y1="52" x2="26" y2="50.2" stroke="#b9f4cd" strokeWidth=".55" />
<line x1="50" y1="52" x2="64" y2="50.2" stroke="#b9f4cd" strokeWidth=".55" />
<line x1="24" y1="61" x2="66" y2="61" stroke="rgba(234,255,241,.4)" strokeWidth=".35" strokeDasharray="1.6 1.6" />
<path d="M25 72 L30 82 L45 88.5 L60 82 L65 72" fill="none" stroke="rgba(185,244,205,.75)" strokeWidth=".5" />
<g fill="#eafff1" stroke="#0a1a10" strokeWidth=".35">
<circle cx="29.5" cy="50.6" r="1.05" /><circle cx="40.5" cy="52" r="1.05" />
<circle cx="50" cy="52" r="1.05" /><circle cx="60.5" cy="50.6" r="1.05" />
<circle cx="24" cy="61" r="1.05" /><circle cx="66" cy="61" r="1.05" />
<circle cx="45" cy="64" r="1.05" />
<circle cx="30" cy="82" r="1.15" /><circle cx="60" cy="82" r="1.15" />
<circle cx="45" cy="88.5" r="1.15" />
</g>
</svg>
<span className="fxlearnpill">46 PAGES</span>
<span className="fxlearntag fxlearncanthal">Canthal tilt<small>eye corner angle</small></span>
<div className="fxlearnthirds">
<span>UPPER<i style={{background: "#35c47c"}}></i></span>
<span>MID<i style={{background: "#ffd84d"}}></i></span>
<span>LOWER<i style={{background: "#ff7a66"}}></i></span>
</div>
<span className="fxlearnlesson"><b>LESSON 05</b>&nbsp; FACE THIRDS</span>
<span className="fxlearntag fxlearnharmony">Harmony<small>every feature together</small></span>
</div>
<h3>Learn</h3><p>46 pages that teach the language behind your score.</p></Link>
<Link className="fcard" href="/vault"><div className="fxvis">
<div className="fxglow" style={{width: "210px", height: "210px", background: "#1d7a4d", left: "-60px", bottom: "-70px"}}></div>
<div className="fxsearch">&#128269; Search <b>debloat</b>, mewing, jaw...</div>
<div className="fxfan">
<div className="fxpcard" style={{top: "104px", transform: "translateX(-58%) rotate(-5deg)"}}><b>Debloating</b><span>The full method guide</span></div>
<div className="fxpcard" style={{top: "192px", transform: "translateX(-42%) rotate(4deg)"}}><b>Canthal Tilt</b><span>Term, explained plainly</span></div>
<div className="fxpcard" style={{top: "282px", transform: "translateX(-50%)"}}><b>Mewing</b><span>Glossary plus methods</span></div>
</div>
</div>
<h3>The Vault</h3><p>Deep methods and terms when you want the full arsenal.</p></Link>
    </div>
  );
}
