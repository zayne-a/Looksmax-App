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
<Link className="fcard" href="/learn"><div className="fxvis fxlearnvis">
<div className="fxlearnhead"><span className="fxlearnpill">46 PAGES</span><span className="fxlearncount">Page 12 of 46</span></div>
<div className="fxlearnprogress"><i></i></div>
<div className="fxbookwrap"><i className="fxbooklayer fxbooklayer2"></i><i className="fxbooklayer"></i><i className="fxbookmark"></i>
<div className="fxbook">
<div className="fxbookpage">
<span className="fxbookkicker">LESSON 04 · SCORE</span>
<h4>PSL scale</h4>
<p className="fxbookdef"><b>PSL</b> rates the whole face out of 8. Most faces land near the middle.</p>
<div className="fxbookscalehead"><span>EXAMPLE</span><b>4.6<small> / 8</small></b></div>
<div className="fxbookscale"><i></i></div>
<div className="fxbooklabels"><span>Average 4.0</span><span>Strong 5.5+</span><span>Elite 7.0+</span></div>
<p className="fxbooknote"><b>7.0 is rare.</b> Every number, explained in plain words.</p>
</div>
<div className="fxbookpage fxbookright">
<span className="fxbookkicker">LESSON 05</span>
<h4>Face thirds</h4>
<div className="fxbookthirds"><span className="fxcapsule"><i></i><i></i><i></i></span>
<span className="fxbooktlabels"><span><i style={{background: "#35c47c"}}></i>Upper</span><span><i style={{background: "#e6b800"}}></i>Mid</span><span><i style={{background: "#ff7a66"}}></i>Lower</span></span></div>
<div className="fxbookharmony"><b>HARMONY</b><span>How every feature fits together, not one feature alone.</span></div>
</div>
</div></div>
<div className="fxlearnterms2">
<div className="fxlearnterm2 fxlearnmint"><b>Canthal tilt</b><span>Eye corner angle</span></div>
<div className="fxlearnterm2 fxlearngold"><b>Gonial angle</b><span>Jaw corner angle</span></div>
<div className="fxlearnterm2 fxlearncoral"><b>Harmony</b><span>Features together</span></div>
</div>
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
