// Meal tracker nutrition database + deterministic math.
//
// The AI (src/app/api/meal-ai) only IDENTIFIES food and estimates grams;
// every nutrient number the user sees is computed HERE, deterministically,
// from this table. Values are generic per-100g figures in the USDA
// ballpark for the plain/cooked form named — they are estimates for
// tracking, not lab values, which is exactly why the API returns ranges.
//
// Sodium is milligrams per 100g; protein/carbs/fat/fibre are grams
// per 100g (fibre values are the same USDA-ballpark generic figures).

export interface Nutrients {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG: number;
  sodiumMg: number;
}

export interface MealFood {
  key: string;
  name: string;
  category: string;
  per100: Nutrients;
  /** Typical single serving, grams — a UI hint, never used in math. */
  typicalServingG: number;
}

// [key, name, category, kcal, proteinG, carbsG, fatG, sodiumMg, fibreG, servingG]
type Row = [string, string, string, number, number, number, number, number, number, number];

const ROWS: Row[] = [
  // Proteins
  ["chicken_breast", "Chicken breast, cooked", "protein", 165, 31, 0, 3.6, 74, 0, 150],
  ["chicken_thigh", "Chicken thigh with skin, cooked", "protein", 209, 26, 0, 10.9, 84, 0, 150],
  ["turkey_breast", "Turkey breast, cooked", "protein", 147, 30, 0, 2.1, 65, 0, 150],
  ["lean_beef", "Lean beef, cooked", "protein", 250, 26, 0, 15, 72, 0, 150],
  ["ground_beef", "Ground beef 80/20, cooked", "protein", 254, 26, 0, 17.8, 72, 0, 150],
  ["pork_chop", "Pork chop, cooked", "protein", 231, 27, 0, 13.6, 62, 0, 150],
  ["salmon", "Salmon, cooked", "protein", 208, 20, 0, 13, 59, 0, 150],
  ["tuna_canned", "Tuna, canned in water", "protein", 132, 28, 0, 1, 338, 0, 145],
  ["white_fish", "White fish (cod/tilapia), cooked", "protein", 105, 22, 0, 1.4, 78, 0, 150],
  ["shrimp", "Shrimp, cooked", "protein", 99, 24, 0.2, 0.3, 111, 0, 120],
  ["egg_whole", "Egg, whole, cooked", "protein", 143, 12.6, 0.7, 9.5, 124, 0, 50],
  ["egg_white", "Egg white, cooked", "protein", 52, 11, 0.7, 0.2, 166, 0, 33],
  ["tofu", "Tofu, firm", "protein", 144, 17, 3, 8.7, 14, 2.3, 120],
  ["tempeh", "Tempeh", "protein", 193, 19, 9, 11, 9, 9, 100],
  ["paneer", "Paneer", "protein", 265, 18, 3.6, 20, 18, 0, 60],
  ["bacon", "Bacon, cooked", "protein", 541, 37, 1.4, 42, 1717, 0, 24],
  ["sausage", "Pork sausage, cooked", "protein", 301, 12, 2, 27, 820, 0, 60],
  ["ham_deli", "Ham, deli sliced", "protein", 145, 21, 1.5, 5.5, 1203, 0.5, 56],
  // Grains & breads
  ["white_rice_cooked", "White rice, cooked", "grain", 130, 2.7, 28, 0.3, 1, 0.4, 180],
  ["brown_rice_cooked", "Brown rice, cooked", "grain", 112, 2.6, 24, 0.9, 5, 1.8, 180],
  ["biryani", "Chicken biryani", "grain", 164, 7, 22, 5.5, 380, 1.5, 300],
  ["pasta_cooked", "Pasta, cooked", "grain", 158, 5.8, 31, 0.9, 1, 1.8, 200],
  ["noodles_cooked", "Instant noodles, cooked", "grain", 190, 4, 27, 7.5, 950, 1.5, 200],
  ["oats_dry", "Oats, dry", "grain", 389, 17, 66, 6.9, 2, 10.6, 40],
  ["white_bread", "White bread", "grain", 265, 9, 49, 3.2, 491, 2.7, 30],
  ["whole_wheat_bread", "Whole wheat bread", "grain", 247, 13, 41, 3.4, 400, 6, 30],
  ["roti_chapati", "Roti / chapati", "grain", 297, 9, 55, 4, 200, 4, 40],
  ["naan", "Naan", "grain", 310, 9, 51, 7, 430, 2, 90],
  ["tortilla_flour", "Flour tortilla", "grain", 312, 8.5, 52, 7.5, 640, 3, 49],
  ["quinoa_cooked", "Quinoa, cooked", "grain", 120, 4.4, 21, 1.9, 7, 2.8, 185],
  ["corn_cooked", "Corn, cooked", "grain", 96, 3.4, 21, 1.5, 15, 2.4, 150],
  ["breakfast_cereal", "Breakfast cereal, sweetened", "grain", 390, 5, 85, 2, 450, 3, 40],
  ["pancakes", "Pancakes", "grain", 227, 6.4, 28, 9.7, 439, 1.5, 120],
  // Dairy
  ["milk_whole", "Milk, whole", "dairy", 61, 3.2, 4.8, 3.3, 43, 0, 240],
  ["milk_skim", "Milk, skim", "dairy", 34, 3.4, 5, 0.1, 42, 0, 240],
  ["greek_yogurt", "Greek yogurt, plain 2%", "dairy", 73, 10, 3.9, 1.9, 36, 0, 170],
  ["curd_yogurt", "Curd / plain yogurt, whole", "dairy", 63, 3.5, 4.7, 3.3, 46, 0, 150],
  ["cheddar", "Cheddar cheese", "dairy", 403, 25, 1.3, 33, 621, 0, 30],
  ["mozzarella", "Mozzarella", "dairy", 300, 22, 2.2, 22, 627, 0, 30],
  ["cottage_cheese", "Cottage cheese", "dairy", 98, 11, 3.4, 4.3, 364, 0, 110],
  ["butter", "Butter", "dairy", 717, 0.9, 0.1, 81, 11, 0, 10],
  ["whey_protein_powder", "Whey protein powder", "dairy", 380, 75, 8, 4, 220, 0, 30],
  // Vegetables
  ["potato_cooked", "Potato, cooked", "vegetable", 87, 1.9, 20, 0.1, 5, 2.1, 170],
  ["sweet_potato", "Sweet potato, cooked", "vegetable", 90, 2, 21, 0.2, 36, 3, 150],
  ["french_fries", "French fries", "vegetable", 312, 3.4, 41, 15, 210, 3.8, 120],
  ["broccoli", "Broccoli, cooked", "vegetable", 35, 2.4, 7.2, 0.4, 41, 3.3, 150],
  ["spinach_cooked", "Spinach, cooked", "vegetable", 23, 3, 3.8, 0.3, 70, 2.4, 150],
  ["mixed_vegetables", "Mixed vegetables, cooked", "vegetable", 65, 2.6, 13, 0.4, 60, 3, 150],
  ["green_salad", "Green salad, no dressing", "vegetable", 15, 1.4, 2.9, 0.2, 28, 1.5, 100],
  ["tomato", "Tomato", "vegetable", 18, 0.9, 3.9, 0.2, 5, 1.2, 120],
  ["onion", "Onion", "vegetable", 40, 1.1, 9.3, 0.1, 4, 1.7, 80],
  ["avocado", "Avocado", "vegetable", 160, 2, 9, 15, 7, 6.7, 100],
  // Fruit
  ["banana", "Banana", "fruit", 89, 1.1, 23, 0.3, 1, 2.6, 118],
  ["apple", "Apple", "fruit", 52, 0.3, 14, 0.2, 1, 2.4, 180],
  ["orange", "Orange", "fruit", 47, 0.9, 12, 0.1, 0, 2.4, 130],
  ["mango", "Mango", "fruit", 60, 0.8, 15, 0.4, 1, 1.6, 165],
  ["grapes", "Grapes", "fruit", 69, 0.7, 18, 0.2, 2, 0.9, 150],
  ["berries_mixed", "Mixed berries", "fruit", 50, 0.8, 12, 0.4, 2, 3.5, 150],
  // Legumes
  ["lentils_dal_cooked", "Lentils / dal, cooked", "legume", 116, 9, 20, 0.4, 2, 7.9, 200],
  ["chickpeas_cooked", "Chickpeas, cooked", "legume", 164, 9, 27, 2.6, 7, 7.6, 165],
  ["black_beans_cooked", "Black beans, cooked", "legume", 132, 8.9, 24, 0.5, 1, 8.7, 170],
  ["hummus", "Hummus", "legume", 166, 7.9, 14, 9.6, 379, 6, 60],
  // Fats, nuts, sauces
  ["olive_oil", "Olive oil", "fat", 884, 0, 0, 100, 2, 0, 14],
  ["cooking_oil_ghee", "Cooking oil / ghee", "fat", 884, 0, 0, 100, 0, 0, 10],
  ["peanut_butter", "Peanut butter", "fat", 588, 25, 20, 50, 459, 6, 32],
  ["almonds", "Almonds", "fat", 579, 21, 22, 50, 1, 12.5, 28],
  ["mixed_nuts", "Mixed nuts", "fat", 607, 20, 21, 54, 5, 7, 28],
  ["mayonnaise", "Mayonnaise", "sauce", 680, 1, 0.6, 75, 635, 0, 15],
  ["ketchup", "Ketchup", "sauce", 112, 1.3, 27, 0.1, 907, 0.3, 17],
  ["curry_sauce", "Curry sauce / gravy", "sauce", 110, 2, 8, 8, 420, 1.5, 120],
  // Prepared / fast food / sweets / drinks
  ["burger_beef", "Beef burger with bun", "prepared", 250, 13, 24, 11, 520, 1.5, 220],
  ["pizza_cheese", "Cheese pizza", "prepared", 266, 11, 33, 10, 598, 2.3, 125],
  ["fried_chicken", "Fried chicken with breading", "prepared", 246, 19, 9, 14, 560, 0.5, 180],
  ["sandwich_ham_cheese", "Ham & cheese sandwich", "prepared", 240, 13, 26, 9, 820, 2, 180],
  ["samosa", "Samosa", "prepared", 308, 5, 32, 18, 480, 2.5, 100],
  ["chocolate", "Milk chocolate", "sweet", 535, 7.6, 59, 30, 79, 3.4, 40],
  ["ice_cream", "Ice cream, vanilla", "sweet", 207, 3.5, 24, 11, 80, 0.7, 100],
  ["cookies", "Cookies", "sweet", 488, 5.5, 65, 23, 340, 2, 40],
  ["cola", "Cola / soda", "drink", 42, 0, 10.6, 0, 4, 0, 355],
  ["orange_juice", "Orange juice", "drink", 45, 0.7, 10.4, 0.2, 1, 0.2, 240],
  ["protein_bar", "Protein bar", "sweet", 360, 30, 38, 10, 280, 5, 60],
];

/** Energy from macros (Atwater): protein/carbs 4, fat 9, fibre 2.
 *  Displayed kcal is DERIVED this way for database foods so the
 *  numbers a user can check in their head always reconcile:
 *  kcal ~= 4*protein + 4*(carbs-fibre) + 9*fat + 2*fibre. */
export function atwaterKcal(n: {
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG?: number | null;
}): number {
  const fibre = Math.min(Math.max(n.fibreG ?? 0, 0), Math.max(n.carbsG, 0));
  return Math.round(
    4 * Math.max(n.proteinG, 0) +
      4 * Math.max(n.carbsG - fibre, 0) +
      9 * Math.max(n.fatG, 0) +
      2 * fibre
  );
}

export const MEAL_FOODS: MealFood[] = ROWS.map(
  ([key, name, category, _kcal, proteinG, carbsG, fatG, sodiumMg, fibreG, serving]) => ({
    key,
    name,
    category,
    // kcal derived from macros, not the table's rounded figure:
    // portion trust dies when 32P/28C/36F is labelled 620 kcal.
    per100: {
      kcal: atwaterKcal({ proteinG, carbsG, fatG, fibreG }),
      proteinG,
      carbsG,
      fatG,
      fibreG,
      sodiumMg,
    },
    typicalServingG: serving,
  })
);

/**
 * Reconcile a transcribed label/barcode nutrient block. Impossible
 * composition is corrected, never shown as fact: fibre cannot exceed
 * carbs, protein+carbs+fat cannot exceed ~105g per 100g (scaled down
 * proportionally when OCR invents mass), and kcal that disagrees with
 * its own macros by >20% is replaced by the Atwater figure.
 */
export function reconcileNutrientBlock(
  block: Partial<Record<keyof Nutrients, number | null>>,
  per: "100g" | "serving"
): Partial<Record<keyof Nutrients, number | null>> {
  const out = { ...block };
  if (out.fibreG != null && out.carbsG != null && out.fibreG > out.carbsG) {
    out.fibreG = out.carbsG;
  }
  if (per === "100g" && out.proteinG != null && out.carbsG != null && out.fatG != null) {
    const mass = out.proteinG + out.carbsG + out.fatG;
    if (mass > 105) {
      const k = 105 / mass;
      out.proteinG = Math.round(out.proteinG * k * 10) / 10;
      out.carbsG = Math.round(out.carbsG * k * 10) / 10;
      out.fatG = Math.round(out.fatG * k * 10) / 10;
      if (out.fibreG != null) out.fibreG = Math.min(out.fibreG, out.carbsG);
    }
  }
  if (out.proteinG != null && out.carbsG != null && out.fatG != null) {
    const derived = atwaterKcal({
      proteinG: out.proteinG,
      carbsG: out.carbsG,
      fatG: out.fatG,
      fibreG: out.fibreG ?? 0,
    });
    if (
      out.kcal == null ||
      Math.abs(out.kcal - derived) > Math.max(40, derived * 0.2)
    ) {
      out.kcal = derived;
    }
  }
  return out;
}

const FOOD_MAP = new Map(MEAL_FOODS.map((f) => [f.key, f]));

export function isMealFoodKey(key: unknown): key is string {
  return typeof key === "string" && FOOD_MAP.has(key);
}

export function foodByKey(key: string): MealFood | null {
  return FOOD_MAP.get(key) ?? null;
}

// ---------- Deterministic nutrient math ----------

export const ZERO_NUTRIENTS: Nutrients = {
  kcal: 0,
  proteinG: 0,
  carbsG: 0,
  fatG: 0,
  fibreG: 0,
  sodiumMg: 0,
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function roundNutrients(n: Nutrients): Nutrients {
  return {
    kcal: Math.round(n.kcal),
    proteinG: round1(n.proteinG),
    carbsG: round1(n.carbsG),
    fatG: round1(n.fatG),
    fibreG: round1(n.fibreG),
    sodiumMg: Math.round(n.sodiumMg),
  };
}

/** Nutrients in `grams` of a food whose per-100g values are given. */
export function nutrientsForGrams(per100: Nutrients, grams: number): Nutrients {
  const f = grams / 100;
  return roundNutrients({
    kcal: per100.kcal * f,
    proteinG: per100.proteinG * f,
    carbsG: per100.carbsG * f,
    fatG: per100.fatG * f,
    fibreG: per100.fibreG * f,
    sodiumMg: per100.sodiumMg * f,
  });
}

export function addNutrients(a: Nutrients, b: Nutrients): Nutrients {
  return roundNutrients({
    kcal: a.kcal + b.kcal,
    proteinG: a.proteinG + b.proteinG,
    carbsG: a.carbsG + b.carbsG,
    fatG: a.fatG + b.fatG,
    fibreG: a.fibreG + b.fibreG,
    sodiumMg: a.sodiumMg + b.sodiumMg,
  });
}

export function sumNutrients(list: Nutrients[]): Nutrients {
  return list.reduce(addNutrients, { ...ZERO_NUTRIENTS });
}

/** Derive per-100g values from per-serving values (label/barcode math). */
export function per100FromServing(perServing: Nutrients, servingG: number): Nutrients {
  return nutrientsForGrams(perServing, (100 / servingG) * 100);
}

// ---------- Meal items: AI identification in, nutrients out ----------

export interface MealItemInput {
  foodKey: string;
  gramsLow: number;
  gramsEstimate: number;
  gramsHigh: number;
  /** 0..1 identification confidence, null when the AI stated none
   *  (unknown is not 0 — 0 would claim maximum uncertainty). */
  confidence: number | null;
  /** 0..1 confidence in the PORTION (gram estimate), distinct from
   *  identification confidence. The AI's own figure when it states
   *  one; otherwise derived deterministically from the relative
   *  width of its gram range (wider range = less portion certainty,
   *  capped at 0.85 — a photo portion is never near-certain). */
  portionConfidence: number;
  notes: string;
  hiddenIngredients: string[];
}

export interface NutrientRange {
  low: Nutrients;
  estimate: Nutrients;
  high: Nutrients;
}

export interface ComputedMealItem extends MealItemInput {
  name: string;
  nutrients: NutrientRange;
}

export interface ComputedMeal {
  items: ComputedMealItem[];
  totals: NutrientRange;
}

export const MAX_GRAMS_PER_ITEM = 2000;
export const MAX_MEAL_ITEMS = 20;

function finiteNum(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/**
 * Validate raw AI meal items against the database. Unknown foodKeys and
 * malformed gram ranges are DROPPED (never guessed at); gram ordering is
 * repaired by sorting low/high and clamping the estimate between them.
 * Returns the surviving items plus how many were dropped, so the caller
 * can fail loud when nothing survives.
 */
/** Largest plausible VISIBLE portion of one item on one plate.
 *  An AI estimate beyond this is a portion hallucination (1000g of
 *  egg, 500g of oil): it is capped and flagged, and the user can
 *  still edit grams upward before saving if the plate really was
 *  that large. */
const PORTION_CAP_OVERRIDES: Record<string, number> = {
  egg_whole: 300, // ~6 eggs
  egg_white: 200,
  white_bread: 160, whole_wheat_bread: 160, // ~4 slices
  roti_chapati: 200, naan: 270, tortilla_flour: 200,
  avocado: 300, banana: 360, apple: 400, orange: 390, mango: 400,
  olive_oil: 60, cooking_oil_ghee: 60, butter: 60,
  mayonnaise: 80, ketchup: 80, curry_sauce: 300,
  cheddar: 150, mozzarella: 150, paneer: 300,
  whey_protein_powder: 90, protein_bar: 180,
  bacon: 120, sausage: 300, ham_deli: 200,
  almonds: 150, mixed_nuts: 150, peanut_butter: 128,
  oats_dry: 150, breakfast_cereal: 150, chocolate: 200, cookies: 200,
  cola: 1000, orange_juice: 750, milk_whole: 750, milk_skim: 750,
};
const PORTION_CAP_BY_CATEGORY: Record<string, number> = {
  protein: 600, grain: 650, dairy: 600, vegetable: 650, fruit: 500,
  legume: 650, fat: 150, sauce: 250, prepared: 850, sweet: 300, drink: 1000,
};
export function plausibleMaxGrams(food: MealFood): number {
  return (
    PORTION_CAP_OVERRIDES[food.key] ??
    PORTION_CAP_BY_CATEGORY[food.category] ??
    650
  );
}

export function validateMealItems(raw: unknown): {
  items: MealItemInput[];
  dropped: number;
} {
  if (!Array.isArray(raw)) return { items: [], dropped: 0 };
  const merged = new Map<string, MealItemInput>();
  let dropped = Math.max(0, raw.length - MAX_MEAL_ITEMS);
  for (const entry of raw.slice(0, MAX_MEAL_ITEMS)) {
    const e = (typeof entry === "object" && entry !== null ? entry : {}) as Record<
      string,
      unknown
    >;
    const est = finiteNum(e.gramsEstimate);
    if (!isMealFoodKey(e.foodKey) || est === null || est <= 0) {
      dropped += 1;
      continue;
    }
    const food = foodByKey(e.foodKey) as MealFood;
    const cap = plausibleMaxGrams(food);
    const capped = est > cap;
    const estimate = clamp(est, 1, cap);
    const lowRaw = finiteNum(e.gramsLow);
    const highRaw = finiteNum(e.gramsHigh);
    let low = lowRaw === null ? estimate : clamp(lowRaw, 1, cap);
    let high = highRaw === null ? estimate : clamp(highRaw, 1, cap);
    if (low > high) [low, high] = [high, low];
    const conf = finiteNum(e.confidence);
    const portionConfRaw = finiteNum(e.portionConfidence);
    const relWidth = (high - low) / Math.max(estimate, 1);
    let portionConfidence =
      portionConfRaw === null
        ? Math.round(clamp(0.85 - relWidth * 0.5, 0.1, 0.85) * 100) / 100
        : Math.round(clamp(portionConfRaw, 0, 1) * 100) / 100;
    if (capped) portionConfidence = Math.min(portionConfidence, 0.35);
    // A photo portion is never exact: enforce an honest minimum
    // range width. Narrower AI ranges are widened, not trusted.
    const minHalfWidth =
      portionConfidence >= 0.8 ? 0.12 : portionConfidence >= 0.6 ? 0.18 : 0.28;
    low = Math.min(low, estimate * (1 - minHalfWidth));
    high = Math.max(high, estimate * (1 + minHalfWidth));
    const gramsEstimate = Math.round(estimate);
    const gramsLow = Math.max(1, Math.round(Math.min(low, gramsEstimate)));
    const gramsHigh = Math.round(
      clamp(Math.max(high, gramsEstimate), gramsEstimate, cap * 1.25)
    );
    const baseNotes = typeof e.notes === "string" ? e.notes.slice(0, 160) : "";
    const notes = capped
      ? `${baseNotes ? `${baseNotes} ` : ""}Portion capped to a plausible visible serving; edit grams if the plate was larger.`.slice(0, 220)
      : baseNotes;
    const item: MealItemInput = {
      foodKey: e.foodKey,
      gramsLow,
      gramsEstimate,
      gramsHigh,
      portionConfidence,
      confidence:
        conf === null ? null : round1(clamp(conf, 0, 1) * 100) / 100,
      notes,
      hiddenIngredients: Array.isArray(e.hiddenIngredients)
        ? e.hiddenIngredients
            .filter((h): h is string => typeof h === "string")
            .map((h) => h.slice(0, 60))
            .slice(0, 6)
        : [],
    };
    const prior = merged.get(item.foodKey);
    if (!prior) {
      merged.set(item.foodKey, item);
    } else {
      // Same food listed twice is one portion, not two plates.
      prior.gramsLow += item.gramsLow;
      prior.gramsEstimate = Math.min(cap, prior.gramsEstimate + item.gramsEstimate);
      prior.gramsHigh = Math.min(Math.round(cap * 1.25), prior.gramsHigh + item.gramsHigh);
      prior.portionConfidence = Math.min(prior.portionConfidence, item.portionConfidence);
      prior.confidence =
        prior.confidence === null || item.confidence === null
          ? (prior.confidence ?? item.confidence)
          : Math.min(prior.confidence, item.confidence);
      prior.hiddenIngredients = [
        ...new Set([...prior.hiddenIngredients, ...item.hiddenIngredients]),
      ].slice(0, 6);
      if (item.notes && !prior.notes.includes(item.notes)) {
        prior.notes = `${prior.notes} ${item.notes}`.trim().slice(0, 220);
      }
    }
  }
  return { items: [...merged.values()], dropped };
}

/** Deterministic nutrient ranges for validated items. */
export function computeMeal(items: MealItemInput[]): ComputedMeal {
  const computed: ComputedMealItem[] = items.map((item) => {
    const food = foodByKey(item.foodKey);
    // validateMealItems guarantees the key exists; a direct caller who
    // skipped validation gets zeros rather than a crash — and a name
    // that makes the mistake visible.
    const per100 = food?.per100 ?? ZERO_NUTRIENTS;
    return {
      ...item,
      name: food?.name ?? `Unknown food (${item.foodKey})`,
      nutrients: {
        low: nutrientsForGrams(per100, item.gramsLow),
        estimate: nutrientsForGrams(per100, item.gramsEstimate),
        high: nutrientsForGrams(per100, item.gramsHigh),
      },
    };
  });
  return {
    items: computed,
    totals: {
      low: sumNutrients(computed.map((i) => i.nutrients.low)),
      estimate: sumNutrients(computed.map((i) => i.nutrients.estimate)),
      high: sumNutrients(computed.map((i) => i.nutrients.high)),
    },
  };
}

// ---------- Daily meal summary (daily_logs answers meal_summary_<day>) ----------

/**
 * Shape the client persists into daily_logs.answers as a JSON string
 * under `meal_summary_<day>` (answers is Record<string,string> on the
 * client, jsonb in Postgres). The coach reads it back for context.
 */
export interface MealDaySummary {
  day: string;
  meals: number;
  kcal: number;
  kcalLow?: number;
  kcalHigh?: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG?: number;
  sodiumMg?: number;
  /** Short item names, e.g. ["Chicken breast", "White rice"]. */
  items?: string[];
}

export function mealSummaryKey(day: string): string {
  return `meal_summary_${day}`;
}

export function mealAiCountKey(day: string): string {
  return `meal_ai_count_${day}`;
}

/** Parse a stored summary (JSON string or already-parsed object). */
export function parseMealSummary(raw: unknown): MealDaySummary | null {
  let obj: unknown = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (typeof obj !== "object" || obj === null) return null;
  const o = obj as Record<string, unknown>;
  const kcal = finiteNum(o.kcal);
  const proteinG = finiteNum(o.proteinG);
  if (kcal === null || proteinG === null || kcal < 0 || proteinG < 0) {
    return null;
  }
  const num = (v: unknown) => {
    const n = finiteNum(v);
    return n === null || n < 0 ? undefined : n;
  };
  return {
    day: typeof o.day === "string" ? o.day : "",
    meals: Math.max(0, Math.round(finiteNum(o.meals) ?? 0)),
    kcal: Math.round(kcal),
    kcalLow: num(o.kcalLow),
    kcalHigh: num(o.kcalHigh),
    proteinG: round1(proteinG),
    carbsG: round1(Math.max(0, finiteNum(o.carbsG) ?? 0)),
    fatG: round1(Math.max(0, finiteNum(o.fatG) ?? 0)),
    fibreG: num(o.fibreG) === undefined ? undefined : round1(num(o.fibreG) as number),
    sodiumMg: num(o.sodiumMg),
    items: Array.isArray(o.items)
      ? o.items.filter((i): i is string => typeof i === "string").slice(0, 12)
      : undefined,
  };
}

/** One context line for the coach, from a parsed summary. */
export function formatMealSummary(s: MealDaySummary): string {
  const range =
    s.kcalLow !== undefined && s.kcalHigh !== undefined
      ? ` (range ${Math.round(s.kcalLow)}-${Math.round(s.kcalHigh)})`
      : "";
  const sodium =
    s.sodiumMg !== undefined ? `, sodium ${Math.round(s.sodiumMg)}mg` : "";
  const fibre = s.fibreG !== undefined ? `, fibre ${s.fibreG}g` : "";
  const items = s.items?.length ? `. Foods: ${s.items.join(", ")}` : "";
  return `Meal log ${s.day}: ${s.meals} meal${s.meals === 1 ? "" : "s"} tracked, ~${s.kcal} kcal${range}, protein ${s.proteinG}g, carbs ${s.carbsG}g, fat ${s.fatG}g${fibre}${sodium}${items}.`;
}
