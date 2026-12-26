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
<Link className="fcard" href="/#app"><div className="fxvis">
<div className="fxglow" style={{width: "220px", height: "220px", background: "#1d7a4d", right: "-60px", top: "-60px"}}></div>
<div className="fxchat">
<div className="fxmaxhead"><img src="/logo.svg" alt="" /><div><b>Max Coach</b><span>Reads your scans and meals</span></div></div>
<div className="fxbubble fxme">Why is my jaw hiding?</div>
<div className="fxbubble fxmax">Sodium ran high yesterday and sleep was short. Tonight: low sodium dinner, water, lights out on time.</div>
<div className="fxlevers"><span className="fxlever fxm">Jaw lever</span><span className="fxlever">Skin lever</span></div>
</div></div>
<h3>AI Coach</h3><p>Max reads your scans and meals, then tells you the next move.</p></Link>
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
<Link className="fcard" href="/learn"><div className="fxvis">
<div className="fxglow" style={{width: "210px", height: "210px", background: "#8a6d1d", right: "-70px", top: "-70px"}}></div>
<span className="fxtag">46 PAGES</span>
<div className="fxlearnwrap">
<div className="fxscalepanel">
<div className="fxscalehead"><b>PSL SCALE<i>Every number explained</i></b><span className="fxbig">8.0<small> / 8</small></span></div>
<div className="fxscalebar"><div className="fxticks"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span className="fxmarker"></span></div>
<div className="fxscalelabels"><span>0 Weak</span><span>Average</span><span>Chadlite</span><span>Excellent</span></div>
</div>
<div className="fxlearnmid">
<div className="fxlearnpanel"><h4>FACE THIRDS</h4><div className="fxthirdsrow">
<svg width="52" height="82" viewBox="0 0 66 102" aria-hidden="true">
<defs><clipPath id="faceclip"><path d="M33 3 C50 3 60 17 60 38 C60 66 49 94 33 99 C17 94 6 66 6 38 C6 17 16 3 33 3 Z"/></clipPath></defs>
<g clipPath="url(#faceclip)">
<rect x="0" y="0" width="66" height="34" fill="rgba(94,232,176,.34)"/>
<rect x="0" y="34" width="66" height="34" fill="rgba(255,216,77,.34)"/>
<rect x="0" y="68" width="66" height="34" fill="rgba(255,138,112,.36)"/>
<line x1="0" y1="34" x2="66" y2="34" stroke="#5ee8b0" strokeWidth="2"/>
<line x1="0" y1="68" x2="66" y2="68" stroke="#ff8a70" strokeWidth="2"/>
</g>
<path d="M33 3 C50 3 60 17 60 38 C60 66 49 94 33 99 C17 94 6 66 6 38 C6 17 16 3 33 3 Z" fill="none" stroke="#f2fff7" strokeWidth="2.4"/>
<path d="M17 27 Q23 23 29 27 M37 27 Q43 23 49 27" fill="none" stroke="#f2fff7" strokeWidth="2.2" strokeLinecap="round"/>
<ellipse cx="23" cy="38" rx="4.6" ry="2.8" fill="#f2fff7"/><ellipse cx="43" cy="38" rx="4.6" ry="2.8" fill="#f2fff7"/>
<path d="M33 42 L30 56 Q33 59 37 56" fill="none" stroke="#f2fff7" strokeWidth="2.2" strokeLinecap="round"/>
<path d="M24 78 Q33 83 42 78" fill="none" stroke="#f2fff7" strokeWidth="2.4" strokeLinecap="round"/>
</svg>
<div className="fxthirdlabels">
<span style={{color: "#5ee8b0"}}><i style={{background: "#5ee8b0"}}></i>Upper</span>
<span style={{color: "#ffd84d"}}><i style={{background: "#ffd84d"}}></i>Mid</span>
<span style={{color: "#ff8a70"}}><i style={{background: "#ff8a70"}}></i>Lower</span>
</div></div></div>
<div className="fxlearnpanel fxharmonybox"><h4>HARMONY</h4>
<svg width="64" height="64" viewBox="0 0 88 88" aria-hidden="true">
<circle cx="44" cy="44" r="31" fill="none" stroke="rgba(94,232,176,.45)" strokeWidth="2.4" strokeDasharray="5 6"/>
<path d="M44 13 L75 44 L44 75 L13 44 Z M44 13 L44 75 M13 44 L75 44" stroke="rgba(207,232,218,.4)" strokeWidth="1.6" fill="none"/>
<circle cx="44" cy="13" r="8" fill="#5ee8b0"/><circle cx="75" cy="44" r="8" fill="#ffd84d"/>
<circle cx="44" cy="75" r="8" fill="#ff8a70"/><circle cx="13" cy="44" r="8" fill="#f2fff7"/>
<circle cx="44" cy="44" r="13" fill="#0c1d15" stroke="#5ee8b0" strokeWidth="2.4"/>
<path d="M38 44 L42.5 48.5 L51 39" fill="none" stroke="#5ee8b0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
</svg>
<p>How it all fits</p></div>
</div>
<div className="fxlearnterms"><span className="fxterm fxhot">Canthal tilt</span><span className="fxterm">Midface</span><span className="fxterm fxwarm">Thirds</span><span className="fxterm">Gonial angle</span><span className="fxterm fxhot">Harmony</span></div>
</div></div>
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
