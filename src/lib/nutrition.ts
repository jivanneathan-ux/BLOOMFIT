import { round } from "./utils";

export interface Macros {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface Targets extends Macros {
  water_ml: number;
}

export const MEAL_SLOTS = ["breakfast", "lunch", "dinner", "snack"] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export const MEAL_LABELS: Record<MealSlot, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snacks",
};

export const EMPTY_MACROS: Macros = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };

export const sumMacros = (items: Macros[]): Macros =>
  items.reduce<Macros>(
    (total, item) => ({
      calories: round(total.calories + item.calories, 1),
      protein_g: round(total.protein_g + item.protein_g, 1),
      carbs_g: round(total.carbs_g + item.carbs_g, 1),
      fat_g: round(total.fat_g + item.fat_g, 1),
    }),
    EMPTY_MACROS,
  );

export const scaleMacros = (item: Macros, servings: number): Macros => ({
  calories: round(item.calories * servings, 1),
  protein_g: round(item.protein_g * servings, 1),
  carbs_g: round(item.carbs_g * servings, 1),
  fat_g: round(item.fat_g * servings, 1),
});

export function balance(consumed: number, target: number) {
  const difference = round(target - consumed, 1);
  return { remaining: Math.max(0, difference), over: Math.max(0, -difference) };
}

/** 4 kcal per gram of protein and carbohydrate, 9 per gram of fat. */
export const caloriesFromMacros = ({ protein_g, carbs_g, fat_g }: Omit<Macros, "calories">) =>
  Math.round(protein_g * 4 + carbs_g * 4 + fat_g * 9);

/**
 * A gentle nudge when the numbers do not add up. Labels round, and fibre and alcohol
 * count differently, so only a clear mismatch is mentioned and nothing is blocked.
 */
export function macroMismatch(item: Macros): number | null {
  const estimated = caloriesFromMacros(item);
  if (estimated === 0 || item.calories === 0) return null;
  const gap = Math.abs(estimated - item.calories);
  return gap > 60 && gap / Math.max(estimated, item.calories) > 0.2 ? estimated : null;
}

/** Averages over the days that have entries. An empty day is unknown, not zero. */
export function loggedAverages(days: (Macros & { food_entries: number })[]) {
  const logged = days.filter((day) => day.food_entries > 0);
  if (logged.length === 0) return { days: 0, ...EMPTY_MACROS };
  const total = sumMacros(logged);
  return {
    days: logged.length,
    calories: Math.round(total.calories / logged.length),
    protein_g: Math.round(total.protein_g / logged.length),
    carbs_g: Math.round(total.carbs_g / logged.length),
    fat_g: Math.round(total.fat_g / logged.length),
  };
}

/** Describes the day without judging it. */
export function calorieMessage(consumed: number, target: number) {
  if (consumed <= 0) return "A fresh page. Log your first bite whenever you're ready.";
  const { remaining, over } = balance(consumed, target);
  if (over > target * 0.1) return "A fuller day today, and that's completely okay. Tomorrow is a new page.";
  if (over > 0 || remaining <= target * 0.08) return "You've nourished yourself beautifully today.";
  if (remaining > target * 0.6) return "Plenty of room for good food. Eat when you're hungry.";
  return "You're doing lovely. Keep listening to your body.";
}

export const formatRinggit = (value: number) =>
  `RM${new Intl.NumberFormat("en-MY", {
    minimumFractionDigits: Number.isInteger(round(value, 2)) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(round(value, 2))}`;

export interface PricedMeal {
  planned_on: string;
  meal_type: MealSlot;
  price_rm: number;
}

export function summariseBudget(
  meals: PricedMeal[],
  dates: string[],
  limits: { daily: number; weekly: number },
) {
  const days = dates.map((date) => {
    const spent = round(
      meals.filter((meal) => meal.planned_on === date).reduce((sum, meal) => sum + meal.price_rm, 0),
      2,
    );
    return { date, spent, over: round(Math.max(0, spent - limits.daily), 2) };
  });
  const total = round(
    days.reduce((sum, day) => sum + day.spent, 0),
    2,
  );
  return {
    days,
    total,
    remaining: round(Math.max(0, limits.weekly - total), 2),
    over: round(Math.max(0, total - limits.weekly), 2),
  };
}

export interface ShoppingMeal {
  name: string;
  serving_label: string;
  planned_on: string;
  meal_type: MealSlot;
  price_rm: number;
}

export interface ShoppingItem {
  name: string;
  servingLabel: string;
  count: number;
  days: string[];
  slots: MealSlot[];
  totalPrice: number;
}

/**
 * Turns a week's planned meals into a shopping list: the same meal twice is one
 * line with a count, so the list reads like a shop rather than a diary.
 */
export function shoppingList(meals: ShoppingMeal[]): ShoppingItem[] {
  const byName = new Map<string, ShoppingItem>();
  for (const meal of meals) {
    const key = meal.name.trim().toLowerCase();
    const existing = byName.get(key);
    if (existing) {
      existing.count += 1;
      existing.totalPrice = round(existing.totalPrice + meal.price_rm, 2);
      if (!existing.days.includes(meal.planned_on)) existing.days.push(meal.planned_on);
      if (!existing.slots.includes(meal.meal_type)) existing.slots.push(meal.meal_type);
    } else {
      byName.set(key, {
        name: meal.name,
        servingLabel: meal.serving_label,
        count: 1,
        days: [meal.planned_on],
        slots: [meal.meal_type],
        totalPrice: round(meal.price_rm, 2),
      });
    }
  }
  return [...byName.values()]
    .map((item) => ({
      ...item,
      days: [...item.days].sort(),
      slots: [...item.slots].sort((a, b) => MEAL_SLOTS.indexOf(a) - MEAL_SLOTS.indexOf(b)),
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** Opens GrabFood's own search. BLOOMFIT never claims to know what is open or what it costs. */
export function grabFoodSearchUrl(query: string) {
  const cleaned = query.replace(/\s+/g, " ").trim().slice(0, 80);
  return `https://food.grab.com/my/en/restaurants?search=${encodeURIComponent(cleaned)}`;
}
