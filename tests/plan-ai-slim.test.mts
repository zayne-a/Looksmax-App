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

const source = readFileSync("src/app/api/plan-ai/route.ts", "utf8");
assert.match(source, /mode === "intake-today"/);
assert.match(source, /leadDeadline: deadline - INTAKE_TODAY_FALLBACK_RESERVE_MS/);
assert.match(source, /maxLeadKeys: 2/);
assert.match(source, /attemptTimeoutMs: INTAKE_TODAY_LEAD_ATTEMPT_MS/);
assert.doesNotMatch(prompt, /—|–/);
console.log("plan-ai-slim: all pass");
