import assert from "node:assert/strict";
import {
  buildCoachProgressRecord,
  parseCoachSnapshot,
  COACH_PROGRESS_RULES,
  parsePersistedRoutineSnapshot,
  routineSnapshotKey,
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
assert.ok(single.includes("PARTIAL stored tick log only"), single);
assert.ok(!single.includes("1/2 ticked"), single);
assert.ok(single.includes("Recorded ticked: SPF"), single);
assert.ok(single.includes("Recorded unticked: Neck training"), single);
assert.ok(!single.includes("/100"), single);


// Regression (Zayne, 2026-12-25): stored habits held only two
// touched keys, Coach claimed "2 unticked" against a real 0/20
// Routine. Partial keys must never become a total.
const partial = buildCoachProgressRecord({
  scans: [scan("2026-12-25", 2.6, 5.6)],
  logs: [
    {
      day: "2026-12-25",
      habits: {
        "skin:SPF 50 every morning": false,
        "skin:A gentle cleanser before the serum, morning and night": false,
      },
      water_ml: 0,
      answers: {},
    },
  ],
  snapshot: null,
  fallbackDate: "2026-12-25",
});
assert.ok(partial.includes("PARTIAL stored tick log only"), partial);
assert.ok(partial.includes("Recorded unticked: SPF 50 every morning"), partial);
assert.ok(partial.includes("gentle cleanser"), partial);
assert.ok(!partial.includes("0/2"), partial);
assert.ok(!/only 2/i.test(partial), partial);
assert.ok(!/2 unticked/i.test(partial), partial);
assert.ok(partial.includes("full live list is in Routine"), partial);
assert.ok(COACH_PROGRESS_RULES.includes("PARTIAL stored tick log has no total"));

// Snapshot path stays exact: 20 real tasks, 0 ticked, all named.
const twenty = parseCoachSnapshot({
  date: "2026-12-25",
  timezone: "Asia/Kolkata",
  tasks: Array.from({ length: 20 }, (_, i) => ({
    title: `Task ${i + 1}`,
    section: "Skin",
    time: "7:00 AM",
    done: false,
  })),
});
assert.ok(twenty);
const exact = buildCoachProgressRecord({
  scans: [scan("2026-12-25", 2.6, 5.6)],
  logs: [],
  snapshot: twenty,
  fallbackDate: "2026-12-25",
});
assert.ok(exact.includes("0/20 ticked"), exact);
for (let i = 1; i <= 20; i++) assert.ok(exact.includes(`Task ${i}`), exact);

// Snapshot validation caps and rejects garbage.
assert.equal(parseCoachSnapshot(null), null);
assert.equal(parseCoachSnapshot({ date: "25-12-2026" }), null);
const capped = parseCoachSnapshot({
  date: "2026-12-25",
  tasks: Array.from({ length: 100 }, (_, i) => ({ title: `Task ${i}`, done: i % 2 === 0 })),
  waterMl: 999999,
});
assert.equal(capped?.tasks.length, 80);
assert.equal(capped?.waterMl, 10000);


// Dynamic exact counts, any day, any list size: 2, 20, 27.
for (const count of [2, 20, 27]) {
  const snap = parseCoachSnapshot({
    date: "2026-12-26",
    timezone: "Asia/Kolkata",
    tasks: Array.from({ length: count }, (_, i) => ({
      title: `Dynamic ${count} task ${i + 1}`,
      section: "Skin",
      time: "7:00 AM",
      done: i === 0,
    })),
  });
  assert.ok(snap);
  const rec = buildCoachProgressRecord({
    scans: [],
    logs: [],
    snapshot: snap,
    fallbackDate: "2026-12-26",
  });
  assert.ok(rec.includes(`1/${count} ticked`), rec);
  assert.ok(rec.includes(`Dynamic ${count} task ${count}`), rec);
}

// Persisted complete snapshot fallback: no direct snapshot, the
// phone-persisted routine_snapshot_<day> JSON is the exact list.
const persistedTasks = Array.from({ length: 27 }, (_, i) => ({
  title: `Persisted task ${i + 1}`,
  section: "Exercise",
  time: "6:00 PM",
  done: i < 5,
}));
const persistedLog = {
  day: "2026-12-25",
  habits: { "skin:SPF 50 every morning": false },
  water_ml: 700,
  answers: {
    [routineSnapshotKey("2026-12-25")]: JSON.stringify({
      date: "2026-12-25",
      timezone: "Asia/Kolkata",
      updatedAt: "2026-12-25T15:50:00.000Z",
      tasks: persistedTasks,
    }),
  },
};
assert.equal(
  parsePersistedRoutineSnapshot(persistedLog, "2026-12-25")?.tasks.length,
  27
);
assert.equal(parsePersistedRoutineSnapshot(persistedLog, "2026-12-24"), null);
const fromPersisted = buildCoachProgressRecord({
  scans: [scan("2026-12-25", 2.6, 5.6)],
  logs: [persistedLog],
  snapshot: null,
  fallbackDate: "2026-12-25",
});
assert.ok(fromPersisted.includes("5/27 ticked"), fromPersisted);
assert.ok(fromPersisted.includes("Persisted task 27"), fromPersisted);
assert.ok(!fromPersisted.includes("PARTIAL stored tick log"), fromPersisted);
assert.ok(fromPersisted.includes("Water today: 700ml"), fromPersisted);

// Empty direct snapshot still uses persisted; fresh direct wins.
const emptyDirect = parseCoachSnapshot({ date: "2026-12-25", tasks: [] });
const fromEmptyDirect = buildCoachProgressRecord({
  scans: [],
  logs: [persistedLog],
  snapshot: emptyDirect,
  fallbackDate: "2026-12-25",
});
assert.ok(fromEmptyDirect.includes("5/27 ticked"), fromEmptyDirect);
const freshDirect = parseCoachSnapshot({
  date: "2026-12-25",
  tasks: [
    { title: "Fresh one", done: true },
    { title: "Fresh two", done: false },
  ],
});
const fromFresh = buildCoachProgressRecord({
  scans: [],
  logs: [persistedLog],
  snapshot: freshDirect,
  fallbackDate: "2026-12-25",
});
assert.ok(fromFresh.includes("1/2 ticked"), fromFresh);
assert.ok(!fromFresh.includes("Persisted task 27"), fromFresh);

// Malformed persisted snapshot falls to partial guard, no total.
const malformed = buildCoachProgressRecord({
  scans: [],
  logs: [
    {
      day: "2026-12-25",
      habits: { "skin:SPF": false },
      answers: { [routineSnapshotKey("2026-12-25")]: "{not json" },
    },
  ],
  snapshot: null,
  fallbackDate: "2026-12-25",
});
assert.ok(malformed.includes("PARTIAL stored tick log only"), malformed);
assert.ok(!malformed.includes("0/1 ticked"), malformed);

const buildingJob = parseCoachSnapshot({date:"2026-12-26",tasks:[{title:"Old task",done:false}],planJob:{status:"running",intakeStatus:"building",intentKind:"steer",startedAt:"2026-12-26T02:56:00.000Z",updatedAt:"2026-12-26T02:56:00.000Z",queuedOffline:false}});
const buildingRecord = buildCoachProgressRecord({scans:[],logs:[],snapshot:buildingJob,fallbackDate:"2026-12-26"});
assert.ok(buildingRecord.includes("PLAN JOB STATUS: BUILDING NOW"), buildingRecord);
assert.ok(buildingRecord.includes("NOT final"), buildingRecord);
assert.ok(buildingRecord.includes("never be described as built or locked"), buildingRecord);
const failedJob = parseCoachSnapshot({date:"2026-12-26",tasks:[],planJob:{status:"failed",intakeStatus:"audit_ready",intentKind:"steer",startedAt:"2026-12-26T02:56:00.000Z",updatedAt:"2026-12-26T02:57:00.000Z",queuedOffline:false}});
assert.ok(buildCoachProgressRecord({scans:[],logs:[],snapshot:failedJob,fallbackDate:"2026-12-26"}).includes("PLAN JOB STATUS: FAILED"));
const refiningJob = parseCoachSnapshot({date:"2026-12-26",tasks:[{title:"SPF",done:true}],planJob:{status:"succeeded",intakeStatus:"built",intentKind:"intake",startedAt:"2026-12-26T02:56:00.000Z",updatedAt:"2026-12-26T02:57:00.000Z",queuedOffline:false,phase:"today_ready_weekly_refining",todayReadyAt:"2026-12-26T02:57:00.000Z",weeklyStatus:"running"}});
const refiningRecord = buildCoachProgressRecord({scans:[],logs:[],snapshot:refiningJob,fallbackDate:"2026-12-26"});
assert.ok(refiningRecord.includes("PLAN JOB STATUS: TODAY READY"), refiningRecord);
assert.ok(refiningRecord.includes("never say today is still building"), refiningRecord);
assert.ok(!refiningRecord.includes("BUILDING NOW"), refiningRecord);
console.log("coach progress tests passed");
