import assert from "node:assert/strict";
import {
  buildCoachProgressRecord,
  parseCoachSnapshot,
  COACH_PROGRESS_RULES,
} from "../src/lib/coach-progress.ts";

const scan = (date: string, psl: number, potential: number) => ({
  created_at: `${date}T10:00:00Z`,
  quiz: { gender: "male" },
  measurements: {
    landmarksDetected: true,
    aiScores: {
      blendedPsl: psl,
      potential: { value: potential, reason: "fixable" },
      criteria: {
        skinQuality: { score: 54, reason: "redness reads 54/100 across cheeks" },
        eyeArea: { score: 71, reason: "canthal tilt reads strong" },
        facialLeanness: { score: 48, reason: "jaw soft under fat" },
        photoQuality: { score: 95, reason: "clear" },
      },
      regions: {
        eyes: { score: 70, reason: "strong" },
        midface: { score: 55, reason: "balanced" },
        lowerThird: { score: 42, reason: "soft" },
        upperThird: { score: 57, reason: "fine" },
      },
    },
  },
});

const snapshot = parseCoachSnapshot({
  date: "2026-12-25",
  timezone: "Asia/Kolkata",
  tasks: [
    { title: "SPF 50+ PA++++", section: "Skin", time: "7:00 AM", done: true },
    { title: "Hands off face", section: "Skin", time: "All day", done: false },
    { title: "Neck training", section: "Exercise", time: "6:00 PM", done: false },
  ],
  waterMl: 900,
  meal: {
    meals: 2, kcal: 1450, proteinG: 82, carbsG: 160, fatG: 48,
    fibreG: 14, sodiumMg: 3100, items: ["biryani"],
  },
  targets: { kcal: 2200, proteinG: 150, carbsG: 240, fatG: 70, waterMl: 2800 },
});
assert.ok(snapshot);
assert.equal(snapshot.tasks.length, 3);

const record = buildCoachProgressRecord({
  scans: [scan("2026-12-25", 4.6, 6.2), scan("2026-12-10", 4.3, 6.0)],
  logs: [
    {
      day: "2026-12-25",
      habits: { "skin:SPF 50+ PA++++": true },
      water_ml: 500,
      weight_kg: 68,
      answers: {},
    },
  ],
  snapshot,
  checkin: { week: 3, adherence: "most", skin_reaction: "calm", sleep_quality: "ok", weight_trend: "down" },
  checkinCount: 3,
  fallbackDate: "2026-12-25",
});

assert.ok(record.includes("Latest scan 2026-12-25: PSL 4.6/8"), record);
assert.ok(record.includes("Eyes 5.6"), record);
assert.ok(record.includes("Previous scan 2026-12-10: PSL 4.3/8"), record);
assert.ok(record.includes("Change over 15 days: PSL +0.3"), record);
assert.ok(record.includes("1/3 ticked"), record);
assert.ok(record.includes("Not ticked yet: Hands off face"), record);
assert.ok(record.includes("Neck training"), record);
assert.ok(record.includes("Water today: 900ml of 2800ml target"), record);
assert.ok(record.includes("protein 82g"), record);
assert.ok(record.includes("sodium 3100mg"), record);
assert.ok(record.includes("protein 82g/150g"), record);
assert.ok(!record.includes("/100"), record);
assert.ok(!COACH_PROGRESS_RULES.includes("63/100"));

// One scan only: honest no-comparison line, stored-log ticks named.
const single = buildCoachProgressRecord({
  scans: [scan("2026-12-25", 4.6, 6.2)],
  logs: [
    {
      day: "2026-12-25",
      habits: { "skin:SPF": true, "exercise:Neck training": false },
      water_ml: 250,
      answers: {},
    },
  ],
  snapshot: null,
  fallbackDate: "2026-12-25",
});
assert.ok(single.includes("No older scan on file"), single);
assert.ok(single.includes("1/2 ticked"), single);
assert.ok(single.includes("Not ticked yet: Neck training"), single);
assert.ok(!single.includes("/100"), single);

// Snapshot validation caps and rejects garbage.
assert.equal(parseCoachSnapshot(null), null);
assert.equal(parseCoachSnapshot({ date: "25-12-2026" }), null);
const capped = parseCoachSnapshot({
  date: "2026-12-25",
  tasks: Array.from({ length: 60 }, (_, i) => ({ title: `Task ${i}`, done: i % 2 === 0 })),
  waterMl: 999999,
});
assert.equal(capped?.tasks.length, 40);
assert.equal(capped?.waterMl, 10000);

console.log("coach progress tests passed");
