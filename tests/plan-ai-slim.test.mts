import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const route = await import("../src/app/api/plan-ai/route.ts");

const blend = {
  criteria: {
    skinQuality: { score: 38, reason: "visible texture and marks" },
    eyeArea: { score: 44, reason: "under-eye darkness" },
    lowerThird: { score: 47, reason: "soft jaw definition" },
    hair: { score: 62, reason: "good density" },
    symmetry: { score: 58, reason: "balanced" },
    harmony: { score: 52, reason: "features fit" },
    dimorphism: { score: 55, reason: "moderate" },
    definition: { score: 46, reason: "puffiness" },
  },
  regions: null,
  potential: { value: 5.8, reason: "skin and sleep levers" },
  blendedPsl: 4.6,
  gPart: 4.4,
  aPart: 4.8,
};
const protocols = ["skin", "diet", "exercise", "style", "sleep"].flatMap((sectionId) =>
  Array.from({ length: 8 }, (_, i) => ({
    sectionId,
    title: `${sectionId} protocol ${i}`,
    detail: "x".repeat(500),
    frequency: "daily",
    requiresHair: false,
    requiresBeard: false,
    requiresGlasses: false,
  }))
);
const prompt = route.buildIntakeTodayUserText(
  blend as never,
  {
    gender: "male",
    hairStatus: "full",
    beardStatus: "stubble",
    wearsGlasses: "no",
    bodyGoal: "lean muscle",
    sleepHours: "6",
    privateJunk: "y".repeat(5000),
  },
  {
    coachProfile: "Allergy: fragrance. ".repeat(400),
    coachSteer: "35 minutes daily",
    checkin: { skinReaction: "calm", sleepQuality: "poor", weightTrend: "stable" },
    meals: [],
  } as never,
  protocols as never,
  null
);
assert.match(prompt, /Exactly 2 tasks per section/);
assert.match(prompt, /WEAKEST FIXABLE SIGNAL: skinQuality/);
assert.match(prompt, /addresses exactly "skinQuality"/);
assert.doesNotMatch(prompt, /privateJunk|KB EXCERPTS|RETRIEVED|YESTERDAY/);
assert.ok(prompt.length < 9000, `slim prompt too long: ${prompt.length}`);
assert.equal((prompt.match(/protocol \d/g) ?? []).length, 15);

function plan(tasksPerSection: number, addresses = "skinQuality") {
  return JSON.stringify({
    sections: ["skin", "diet", "exercise", "style", "sleep"].map((id) => ({
      id,
      title: id,
      summary: "Today",
      whyForYou: "Your scan",
      tasks: Array.from({ length: tasksPerSection }, (_, i) => ({
        title: `${id} task ${i + 1}`,
        detail: "Do it today at the planned time.",
        frequency: "daily",
        whyYou: "Skin quality is 38/100.",
        addresses: id === "skin" && i === 0 ? addresses : "general",
      })),
    })),
    priority: ["skinQuality", "eyeArea"],
  });
}
const slimOptions = { exactTasksPerSection: 2, minTasksTotal: 10, maxTasksTotal: 10 };
assert.ok(route.parsePlan(plan(2), "skinQuality", slimOptions));
assert.equal(route.parsePlan(plan(3), "skinQuality", slimOptions), null);
assert.equal(route.parsePlan(plan(1), "skinQuality", slimOptions), null);
assert.equal(route.parsePlan(plan(2, "general"), "skinQuality", slimOptions), null);
assert.equal(route.parsePlan("{malformed", "skinQuality", slimOptions), null);

// ---- Hard personalization gates ----
function planWithTask(
  sectionId: string,
  task: { title?: string; detail?: string; whyYou?: string }
) {
  const parsed = JSON.parse(plan(2));
  const section = parsed.sections.find((s: { id: string }) => s.id === sectionId);
  Object.assign(section.tasks[1], task);
  return JSON.stringify(parsed);
}
function gatedParse(raw: string, gates: unknown) {
  return route.parsePlan(raw, "skinQuality", { ...slimOptions, gates } as never);
}
function intakePrompt(quiz: unknown, coachProfile: string | null) {
  return route.buildIntakeTodayUserText(
    blend as never,
    quiz as never,
    (coachProfile ? { coachProfile, coachSteer: null, checkin: null, meals: [] } : null) as never,
    [] as never,
    null
  );
}

// Case 1: bald + no steps + fragrance allergy + no protein tracking.
const case1Quiz = {
  gender: "male", hairStatus: "bald", beardStatus: "stubble",
  wearsGlasses: "yes", bodyGoal: "maintain", budget: "free",
  activityLevel: "light", dietQuality: "average",
};
const case1Profile = [
  "Allergies: fragrance",
  "Does not want: step targets, protein tracking",
  "Diet: vegetarian",
  "Products: Gentle cleanser (keep, daily, reaction: calm)",
  "Time available: 30 minutes",
  "Height: 178 cm",
  "Weight: 72 kg",
  "BMI estimate: 22.7",
].join("\n");
const case1Gates = route.derivePlanGates(case1Quiz as never, case1Profile);
const case1Prompt = intakePrompt(case1Quiz, case1Profile);
assert.match(case1Prompt, /HARD EXCLUSIONS/);
assert.match(case1Prompt, /REASONING ORDER: 1\) weakest scan signal first, 2\) audit metrics, goals, constraints, exclusions, 3\) owned products, 4\) time\/budget/);
assert.match(case1Prompt, /NO HAIR TASKS/);
assert.match(case1Prompt, /NO STEP TARGETS/);
assert.match(case1Prompt, /FRAGRANCE ALLERGY/);
assert.match(case1Prompt, /NO PROTEIN TRACKING/);
assert.match(case1Prompt, /NO MEAT/);
assert.match(case1Prompt, /FREE ONLY/);
assert.match(case1Prompt, /height 178 cm, weight 72 kg, BMI estimate 22\.7 \(estimate only\)/);
assert.match(case1Prompt, /Owned\/kept product types only: cleanser/);
assert.match(case1Prompt, /TIME CAP: about 30 minutes/);
assert.equal(case1Gates.timeCapMinutes, 30);
assert.deepEqual(case1Gates.ownedProducts, ["cleanser"]);
assert.ok(gatedParse(plan(2), case1Gates), "clean plan passes case1 gates");
assert.equal(gatedParse(planWithTask("style", { title: "Book the haircut", detail: "Book a haircut today." }), case1Gates), null);
assert.equal(gatedParse(planWithTask("exercise", { title: "Daily walk", detail: "Walk 10,000 steps today." }), case1Gates), null);
assert.equal(gatedParse(planWithTask("skin", { title: "Apply vitamin serum", detail: "Apply serum at night." }), case1Gates), null);
assert.equal(gatedParse(planWithTask("style", { title: "Wear perfume", detail: "Spray perfume before going out." }), case1Gates), null);
assert.equal(gatedParse(planWithTask("diet", { title: "Hit protein target", detail: "Eat 150g protein today." }), case1Gates), null);
assert.equal(gatedParse(planWithTask("diet", { title: "Chicken lunch", detail: "Eat chicken at lunch." }), case1Gates), null);
assert.equal(gatedParse(planWithTask("diet", { title: "Build protein-anchored meals", detail: "Build each meal around protein." }), case1Gates), null);
assert.equal(gatedParse(planWithTask("diet", { title: "Cut liquid calories", detail: "Skip soda today." }), case1Gates), null);
assert.equal(gatedParse(planWithTask("skin", { whyYou: "This will improve your look." }), case1Gates), null, "generic whyYou rejected");
assert.equal(gatedParse(planWithTask("diet", { detail: "Your BMI is 31.2, so change lunch." }), case1Gates), null, "invented BMI rejected");
assert.ok(gatedParse(planWithTask("diet", { detail: "BMI estimate 22.7 is context only; keep lunch vegetarian and steady." }), case1Gates));
assert.ok(gatedParse(planWithTask("style", { title: "Hat fit check", detail: "No haircut today; check hat fit in the mirror." }), case1Gates), "negated mention does not ban");
assert.ok(gatedParse(planWithTask("skin", { title: "Use kept cleanser", detail: "Use your fragrance-free cleanser at night.", whyYou: "You keep a cleanser and reported a fragrance allergy." }), case1Gates));
assert.equal(gatedParse(planWithTask("exercise", { title: "Long session", detail: "Train for 60 minutes today." }), case1Gates), null, "time cap enforced");

// Case 2: female + clear skin + no products.
const case2Quiz = { gender: "female", hairStatus: "full", wearsGlasses: "no", bodyGoal: "maintain" };
const case2Profile = "Skin: clear, no concerns\nProducts: none\nDoes not use: skincare products";
const case2Gates = route.derivePlanGates(case2Quiz as never, case2Profile);
const case2Prompt = intakePrompt(case2Quiz, case2Profile);
assert.match(case2Prompt, /NO BEARD TASKS/);
assert.match(case2Prompt, /NO CLEANSER\/SERUM\/MOISTURIZER\/SUNSCREEN/);
assert.match(case2Prompt, /NO SKINCARE PRODUCTS/);
assert.ok(gatedParse(plan(2), case2Gates));
assert.equal(gatedParse(planWithTask("style", { title: "Trim beard edges", detail: "Shape the beard line." }), case2Gates), null);
assert.equal(gatedParse(planWithTask("skin", { title: "Apply serum", detail: "Apply serum tonight." }), case2Gates), null);
assert.equal(gatedParse(planWithTask("skin", { title: "Moisturizer layer", detail: "Apply moisturizer after washing." }), case2Gates), null);

// Case 3: male muscle goal with metrics and equipment.
const case3Quiz = {
  gender: "male", hairStatus: "short", beardStatus: "stubble",
  wearsGlasses: "yes", bodyGoal: "build", budget: "mid",
  activityLevel: "moderate", dietQuality: "good",
};
const case3Profile = [
  "Height: 180 cm", "Weight: 70 kg", "Goal weight: 76 kg",
  "Body fat: 14%", "Waist: 78 cm", "BMI estimate: 21.6",
  "Activity level: moderate", "Training experience: beginner",
  "Equipment: dumbbells, gym access",
  "Products: Cleanser (keep, daily, reaction: calm); Sunscreen (keep, daily, reaction: calm)",
  "Time available: 45 minutes", "Water: 2.5 L",
].join("\n");
const case3Gates = route.derivePlanGates(case3Quiz as never, case3Profile);
const case3Prompt = intakePrompt(case3Quiz, case3Profile);
assert.match(case3Prompt, /height 180 cm, weight 70 kg, goal weight 76 kg, body fat 14%, waist 78 cm, BMI estimate 21\.6/);
assert.match(case3Prompt, /activity level moderate, training experience beginner, water 2\.5 l/);
assert.match(case3Prompt, /Owned\/kept product types only: cleanser, sunscreen/);
assert.doesNotMatch(case3Prompt, /EQUIPMENT UNKNOWN|NO GYM/);
assert.ok(gatedParse(planWithTask("exercise", {
  title: "Dumbbell row practice",
  detail: "Dumbbell rows for 12 minutes, aiming to gain 6 kg toward goal weight 76 kg.",
  whyYou: "Your goal weight is 76 kg from 70 kg and skin quality is 38/100.",
}), case3Gates), "equipment, exact metrics and gain target allowed");
assert.ok(gatedParse(planWithTask("diet", {
  title: "Lunch protein portion",
  detail: "Eat 140g protein across the day, sized from your stated weight.",
  whyYou: "You stated weight 70 kg and a build goal.",
}), case3Gates), "numeric protein allowed with exact weight");
assert.ok(gatedParse(planWithTask("skin", {
  title: "Use kept sunscreen",
  detail: "Apply your kept sunscreen before the outdoor walk to training.",
  whyYou: "You keep sunscreen and skin quality is 38/100.",
}), case3Gates));
assert.equal(gatedParse(planWithTask("diet", { detail: "At your weight of 95 kg, eat more at lunch." }), case3Gates), null, "invented weight rejected");
assert.equal(gatedParse(planWithTask("skin", { title: "Apply serum", detail: "Apply serum tonight." }), case3Gates), null, "unowned serum still rejected");
assert.equal(gatedParse(planWithTask("diet", { title: "Build protein-anchored meals", detail: "Build meals around protein." }), case3Gates), null, "generic title rejected even with muscle goal");

// Case 4: unknown everything rejects haircut/steps/serum/protein target.
const unknownGates = route.derivePlanGates({} as never, null);
const unknownPrompt = intakePrompt({}, null);
assert.match(unknownPrompt, /HAIR STATUS UNKNOWN/);
assert.match(unknownPrompt, /NO STEP TARGETS/);
assert.match(unknownPrompt, /NO CLEANSER\/SERUM\/MOISTURIZER\/SUNSCREEN/);
assert.match(unknownPrompt, /METRICS PRECISION: no exact metrics supplied/);
assert.ok(gatedParse(plan(2), unknownGates), "clean plan passes unknown gates");
assert.equal(gatedParse(planWithTask("style", { title: "Get a haircut", detail: "Get a haircut this week." }), unknownGates), null);
assert.equal(gatedParse(planWithTask("exercise", { title: "Walk more", detail: "Walk 10000 steps today." }), unknownGates), null);
assert.equal(gatedParse(planWithTask("skin", { title: "Apply serum", detail: "Apply serum tonight." }), unknownGates), null);
assert.equal(gatedParse(planWithTask("diet", { title: "Protein target", detail: "Eat 150g protein today." }), unknownGates), null);
assert.equal(gatedParse(planWithTask("style", { title: "Trim beard", detail: "Trim the beard line." }), unknownGates), null);
assert.equal(gatedParse(planWithTask("style", { title: "New glasses frames", detail: "Choose frames that suit your face." }), unknownGates), null);
assert.equal(gatedParse(planWithTask("exercise", { title: "Gym dumbbell session", detail: "Use dumbbells at the gym." }), unknownGates), null);
assert.equal(
  route.validatePlanGates(
    [{ id: "skin", tasks: [{ title: "Apply serum", detail: "Tonight.", whyYou: "Skin quality is 38/100." }] }],
    unknownGates
  ),
  false
);

// Extra gate derivations: injury, under 18, equipment none, vegan.
const injuryGates = route.derivePlanGates({ gender: "male", hairStatus: "short", beardStatus: "full", wearsGlasses: "yes" } as never, "Injuries: left knee pain\nEquipment: none");
assert.equal(route.validatePlanGates([{ id: "exercise", tasks: [{ title: "Morning run", detail: "Go running for 10 minutes.", whyYou: "Your audit missed exercise yesterday." }] }], injuryGates), false);
const minorGates = route.derivePlanGates({ gender: "male", age: 16, hairStatus: "short", beardStatus: "none", wearsGlasses: "no" } as never, "Diet: vegan");
assert.equal(route.validatePlanGates([{ id: "skin", tasks: [{ title: "Retinol night", detail: "Apply retinol tonight.", whyYou: "Skin quality is 38/100." }] }], minorGates), false);
assert.equal(route.validatePlanGates([{ id: "diet", tasks: [{ title: "Egg breakfast", detail: "Eat eggs and cheese.", whyYou: "Skin quality is 38/100." }] }], minorGates), false);
assert.equal(route.validatePlanGates([{ id: "diet", tasks: [{ title: "Creatine scoop", detail: "Take creatine after training.", whyYou: "Skin quality is 38/100." }] }], minorGates), false);

// Owned-products-only keeps owned types, bans the rest and buying.
const ownedOnlyGates = route.derivePlanGates(
  { gender: "male", hairStatus: "short", beardStatus: "stubble", wearsGlasses: "yes" } as never,
  "Products: Cleanser (keep, daily, reaction: calm)\nDoes not want: new products, owned products only"
);
assert.ok(gatedParse(planWithTask("skin", {
  title: "Use kept cleanser",
  detail: "Use your kept cleanser at night.",
  whyYou: "You keep a cleanser and skin quality is 38/100.",
}), ownedOnlyGates));
assert.equal(gatedParse(planWithTask("skin", { title: "Buy a serum", detail: "Buy a serum this week." }), ownedOnlyGates), null);
// A logged-meal kcal reference is a fact, not an invented target.
assert.ok(gatedParse(planWithTask("diet", {
  title: "Repeat logged lunch structure",
  detail: "Yesterday logged lunch was 650 kcal; keep the same lunch structure today.",
  whyYou: "Your logged lunch yesterday is the audit fact for this task.",
}), unknownGates));

// Daily and weekly prompts carry the same gates and basis rule.
const dailyPrompt = route.buildDailyUserText(
  blend as never, null, case1Quiz as never,
  { coachProfile: case1Profile, coachSteer: null, meals: [], yesterdayMissed: [], yesterdayTasks: [], adherencePerSection: {}, auditMissedBySection: {} } as never,
  [] as never, null
);
assert.match(dailyPrompt, /HARD EXCLUSIONS/);
assert.match(dailyPrompt, /REASONING ORDER/);
assert.match(dailyPrompt, /NO HAIR TASKS/);
assert.match(dailyPrompt, /NO PROTEIN TRACKING/);
const weeklyPrompt = route.buildUserText(
  blend as never, null, case1Quiz as never, null, null, null, case1Profile
);
assert.match(weeklyPrompt, /HARD EXCLUSIONS/);
assert.match(weeklyPrompt, /REASONING ORDER/);
assert.match(weeklyPrompt, /NO HAIR TASKS/);
assert.match(weeklyPrompt, /height 178 cm, weight 72 kg/);

const source = readFileSync("src/app/api/plan-ai/route.ts", "utf8");
assert.match(source, /mode === "intake-today"/);
assert.match(source, /leadDeadline: deadline - INTAKE_TODAY_FALLBACK_RESERVE_MS/);
assert.match(source, /maxLeadKeys: 2/);
assert.match(source, /attemptTimeoutMs: INTAKE_TODAY_LEAD_ATTEMPT_MS/);
assert.doesNotMatch(prompt, /—|–/);
console.log("plan-ai-slim: all pass");
