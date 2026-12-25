// @ts-nocheck
/**
 * Meal tracker nutrition DB + deterministic math.
 * Run: node tests/meal-foods.test.mts   (Node >= 22, type stripping)
 */
import assert from "node:assert";
import {
  MEAL_FOODS,
  computeMeal,
  formatMealSummary,
  isMealFoodKey,
  nutrientsForGrams,
  parseMealSummary,
  per100FromServing,
  validateMealItems,
  atwaterKcal,
  reconcileNutrientBlock,
  plausibleMaxGrams,
} from "../src/lib/meal-foods.ts";

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
};

check("database has ~70+ unique foods with sane per-100 values", () => {
  assert.ok(MEAL_FOODS.length >= 70, `only ${MEAL_FOODS.length} foods`);
  assert.strictEqual(new Set(MEAL_FOODS.map((f) => f.key)).size, MEAL_FOODS.length);
  for (const f of MEAL_FOODS) {
    const p = f.per100;
    assert.ok(p.kcal >= 0 && p.kcal <= 950, `${f.key} kcal ${p.kcal}`);
    assert.ok(p.proteinG >= 0 && p.proteinG <= 100, f.key);
    assert.ok(p.carbsG >= 0 && p.carbsG <= 100, f.key);
    assert.ok(p.fatG >= 0 && p.fatG <= 100, f.key);
    assert.ok(p.fibreG >= 0 && p.fibreG <= 100, `${f.key} fibre ${p.fibreG}`);
    assert.ok(p.fibreG <= p.carbsG + 0.1, `${f.key} fibre exceeds carbs`);
    assert.ok(p.sodiumMg >= 0 && p.sodiumMg <= 40000, f.key);
    assert.ok(f.typicalServingG > 0, f.key);
  }
});

check("nutrientsForGrams scales linearly and rounds", () => {
  const chicken = MEAL_FOODS.find((f) => f.key === "chicken_breast");
  const n = nutrientsForGrams(chicken.per100, 200);
  assert.strictEqual(n.kcal, 312); // Atwater-derived: 156/100g
  assert.strictEqual(n.proteinG, 62);
  assert.strictEqual(n.sodiumMg, 148);
  assert.deepStrictEqual(nutrientsForGrams(chicken.per100, 0), {
    kcal: 0, proteinG: 0, carbsG: 0, fatG: 0, fibreG: 0, sodiumMg: 0,
  });
  // Fibre scales like every other nutrient (lentils 7.9g/100g).
  const lentils = MEAL_FOODS.find((f) => f.key === "lentils_dal_cooked");
  assert.strictEqual(nutrientsForGrams(lentils.per100, 200).fibreG, 15.8);
});

check("per100FromServing inverts nutrientsForGrams", () => {
  const perServing = { kcal: 250, proteinG: 20, carbsG: 30, fatG: 5, fibreG: 4, sodiumMg: 400 };
  const per100 = per100FromServing(perServing, 50);
  assert.strictEqual(per100.kcal, 500);
  assert.strictEqual(per100.proteinG, 40);
  assert.deepStrictEqual(nutrientsForGrams(per100, 50), perServing);
});

check("validateMealItems drops unknown keys and malformed items", () => {
  const { items, dropped } = validateMealItems([
    { foodKey: "chicken_breast", gramsLow: 120, gramsEstimate: 150, gramsHigh: 190, confidence: 0.9 },
    { foodKey: "unicorn_steak", gramsLow: 1, gramsEstimate: 100, gramsHigh: 200 },
    { foodKey: "white_rice_cooked", gramsEstimate: "lots" },
    { foodKey: "white_rice_cooked", gramsEstimate: -5 },
    "garbage",
  ]);
  assert.strictEqual(items.length, 1);
  assert.strictEqual(dropped, 4);
  assert.strictEqual(items[0].foodKey, "chicken_breast");
});

check("validateMealItems repairs swapped bounds and clamps", () => {
  const { items } = validateMealItems([
    { foodKey: "egg_whole", gramsLow: 120, gramsEstimate: 5000, gramsHigh: 60, confidence: 7 },
    { foodKey: "banana", gramsEstimate: 118 },
  ]);
  assert.strictEqual(items[0].gramsEstimate, 300); // capped to plausible egg portion
  assert.ok(items[0].gramsLow < 300 && items[0].gramsHigh > 300);
  assert.strictEqual(items[0].confidence, 1);
  // Missing bounds are widened to an honest photo range, never zero-width.
  assert.ok(items[1].gramsLow < 118 && items[1].gramsHigh > 118);
  assert.strictEqual(items[1].confidence, null); // unstated = unknown, not 0
});

check("computeMeal totals are the deterministic sum of ranges", () => {
  const { items } = validateMealItems([
    { foodKey: "chicken_breast", gramsLow: 100, gramsEstimate: 150, gramsHigh: 200, confidence: 0.9 },
    { foodKey: "white_rice_cooked", gramsLow: 150, gramsEstimate: 200, gramsHigh: 250, confidence: 0.8 },
  ]);
  const meal = computeMeal(items);
  assert.strictEqual(meal.items.length, 2);
  assert.strictEqual(meal.items[0].name, "Chicken breast, cooked");
  // Atwater kcal: chicken 156*1.5=234, rice 125*2=250.
  assert.strictEqual(meal.totals.estimate.kcal, 234 + 250);
  assert.ok(meal.totals.low.kcal < meal.totals.estimate.kcal);
  assert.ok(meal.totals.high.kcal > meal.totals.estimate.kcal);
  assert.ok(meal.totals.estimate.proteinG > 50);
  // Fibre in item nutrients and totals (rice 0.4g/100g x 200g = 0.8).
  assert.strictEqual(meal.items[1].nutrients.estimate.fibreG, 0.8);
  assert.strictEqual(meal.totals.estimate.fibreG, 0.8);
  assert.ok(meal.totals.high.fibreG >= meal.totals.estimate.fibreG);
  // Repeatability: identical input, identical output.
  assert.deepStrictEqual(computeMeal(items), meal);
});

check("portionConfidence: AI figure kept, else derived from range width", () => {
  const { items } = validateMealItems([
    { foodKey: "egg_whole", gramsLow: 45, gramsEstimate: 50, gramsHigh: 55, confidence: 0.95, portionConfidence: 0.9 },
    { foodKey: "biryani", gramsLow: 150, gramsEstimate: 300, gramsHigh: 450, confidence: 0.8 },
    { foodKey: "banana", gramsEstimate: 118 },
    { foodKey: "apple", gramsLow: 170, gramsEstimate: 180, gramsHigh: 190, portionConfidence: 7 },
  ]);
  assert.strictEqual(items[0].portionConfidence, 0.9); // AI-stated, kept
  assert.ok(items[1].portionConfidence < 0.5, `wide range ${items[1].portionConfidence}`);
  assert.strictEqual(items[2].portionConfidence, 0.85); // derived, capped
  assert.strictEqual(items[3].portionConfidence, 1); // clamped
  for (const i of items) assert.ok(i.portionConfidence >= 0 && i.portionConfidence <= 1);
});

check("isMealFoodKey", () => {
  assert.ok(isMealFoodKey("paneer"));
  assert.ok(!isMealFoodKey("Paneer"));
  assert.ok(!isMealFoodKey(42));
  assert.ok(!isMealFoodKey(null));
});

check("meal summary parse + format round-trip", () => {
  const stored = JSON.stringify({
    day: "2026-12-14", meals: 3, kcal: 2140, kcalLow: 1900, kcalHigh: 2400,
    proteinG: 152.4, carbsG: 210, fatG: 68, fibreG: 24.5, sodiumMg: 2300,
    items: ["Chicken breast", "White rice"],
  });
  const s = parseMealSummary(stored);
  assert.ok(s);
  assert.strictEqual(s.kcal, 2140);
  const line = formatMealSummary(s);
  assert.ok(line.includes("Meal log 2026-12-14: 3 meals"));
  assert.ok(line.includes("range 1900-2400"));
  assert.ok(line.includes("protein 152.4g"));
  assert.strictEqual(s.fibreG, 24.5);
  assert.ok(line.includes("fibre 24.5g"));
  assert.strictEqual(parseMealSummary("not json"), null);
  assert.strictEqual(parseMealSummary({ meals: 1 }), null); // no kcal/protein
  assert.strictEqual(parseMealSummary(null), null);
});

check("hardening: overflow items counted dropped, negative summary rejected", () => {
  const many = Array.from({ length: 25 }, () => ({
    foodKey: "banana",
    gramsEstimate: 100,
  }));
  const { items, dropped } = validateMealItems(many);
  assert.strictEqual(items.length, 1); // duplicates merged into one portion
  assert.strictEqual(dropped, 5);
  assert.strictEqual(
    parseMealSummary({ day: "2026-12-14", meals: 1, kcal: -500, proteinG: 10 }),
    null
  );
  const s = parseMealSummary({
    day: "2026-12-14", meals: 1, kcal: 500, proteinG: 10,
    kcalLow: -1, carbsG: -20, sodiumMg: Number.NaN,
  });
  assert.ok(s);
  assert.strictEqual(s.kcalLow, undefined);
  assert.strictEqual(s.carbsG, 0);
  assert.strictEqual(s.sodiumMg, undefined);
});

console.log(`\n${passed} meal-foods checks passed`);

check("trust: every database food kcal reconciles with its macros", () => {
  for (const f of MEAL_FOODS) {
    assert.strictEqual(f.per100.kcal, atwaterKcal(f.per100), f.key);
    assert.ok(f.per100.proteinG + f.per100.carbsG + f.per100.fatG <= 105, f.key);
  }
  // The paywall lie: 32P/28C/36F is 564 kcal, never 620.
  assert.strictEqual(atwaterKcal({ proteinG: 32, carbsG: 28, fatG: 36 }), 564);
});

check("trust: impossible portions capped, duplicates merged, range honest", () => {
  const { items } = validateMealItems([
    { foodKey: "egg_whole", gramsEstimate: 1000, gramsLow: 990, gramsHigh: 1010, portionConfidence: 0.95 },
    { foodKey: "olive_oil", gramsEstimate: 500 },
    { foodKey: "white_bread", gramsEstimate: 60 },
    { foodKey: "white_bread", gramsEstimate: 60 },
  ]);
  const egg = items.find((i) => i.foodKey === "egg_whole");
  assert.strictEqual(egg.gramsEstimate, plausibleMaxGrams(MEAL_FOODS.find((f) => f.key === "egg_whole")));
  assert.ok(egg.portionConfidence <= 0.35);
  assert.ok(egg.notes.includes("capped"));
  assert.strictEqual(items.find((i) => i.foodKey === "olive_oil").gramsEstimate, 60);
  assert.strictEqual(items.filter((i) => i.foodKey === "white_bread").length, 1);
  assert.strictEqual(items.find((i) => i.foodKey === "white_bread").gramsEstimate, 120);
  for (const i of items) assert.ok(i.gramsHigh - i.gramsLow >= i.gramsEstimate * 0.2, i.foodKey);
});

check("trust: label block impossible composition corrected", () => {
  const bad = reconcileNutrientBlock(
    { kcal: 620, proteinG: 32, carbsG: 28, fatG: 36, fibreG: 40, sodiumMg: 100 },
    "100g"
  );
  assert.strictEqual(bad.fibreG, 28);
  assert.strictEqual(bad.kcal, atwaterKcal(bad));
  const mass = reconcileNutrientBlock(
    { kcal: 900, proteinG: 80, carbsG: 80, fatG: 80, fibreG: 0, sodiumMg: 0 },
    "100g"
  );
  assert.ok(mass.proteinG + mass.carbsG + mass.fatG <= 105.1);
});

check("trust: three reference plates reconcile and read realistic", () => {
  const plate = (raw) => computeMeal(validateMealItems(raw).items).totals.estimate;
  // Eggs avocado toast: 2 eggs, 2 slices, half avocado, oil sheen.
  const toast = plate([
    { foodKey: "egg_whole", gramsEstimate: 100, portionConfidence: 0.85 },
    { foodKey: "whole_wheat_bread", gramsEstimate: 64, portionConfidence: 0.8 },
    { foodKey: "avocado", gramsEstimate: 85, portionConfidence: 0.6 },
    { foodKey: "olive_oil", gramsEstimate: 5, portionConfidence: 0.4 },
  ]);
  assert.ok(toast.kcal >= 440 && toast.kcal <= 520, `toast ${toast.kcal}`);
  assert.ok(toast.proteinG >= 20 && toast.proteinG <= 25, `toast P ${toast.proteinG}`);
  assert.ok(toast.carbsG >= 32 && toast.carbsG <= 40, `toast C ${toast.carbsG}`);
  assert.ok(toast.fatG >= 26 && toast.fatG <= 34, `toast F ${toast.fatG}`);
  assert.ok(Math.abs(toast.kcal - atwaterKcal(toast)) <= 3);
  // Grilled chicken plate.
  const chicken = plate([
    { foodKey: "chicken_breast", gramsEstimate: 180, portionConfidence: 0.75 },
    { foodKey: "white_rice_cooked", gramsEstimate: 200, portionConfidence: 0.7 },
    { foodKey: "broccoli", gramsEstimate: 120, portionConfidence: 0.8 },
    { foodKey: "olive_oil", gramsEstimate: 8, portionConfidence: 0.5 },
  ]);
  assert.ok(chicken.proteinG > 55 && chicken.proteinG < 70, `chicken P ${chicken.proteinG}`);
  assert.ok(Math.abs(chicken.kcal - atwaterKcal(chicken)) <= 3);
  // Indian meal: 2 roti, dal, sabzi, curd, tadka oil.
  const indian = plate([
    { foodKey: "roti_chapati", gramsEstimate: 80, portionConfidence: 0.8 },
    { foodKey: "lentils_dal_cooked", gramsEstimate: 200, portionConfidence: 0.7 },
    { foodKey: "mixed_vegetables", gramsEstimate: 150, portionConfidence: 0.65 },
    { foodKey: "curd_yogurt", gramsEstimate: 100, portionConfidence: 0.8 },
    { foodKey: "cooking_oil_ghee", gramsEstimate: 10, portionConfidence: 0.5 },
  ]);
  assert.ok(indian.kcal > 550 && indian.kcal < 800, `indian ${indian.kcal}`);
  assert.ok(indian.proteinG > 25 && indian.proteinG < 40, `indian P ${indian.proteinG}`);
  assert.ok(Math.abs(indian.kcal - atwaterKcal(indian)) <= 3);
  console.log("plates", { toast, chicken, indian });
});
