import "server-only";
import type { Viewer } from "@/lib/auth/viewer";
import { addDays, type IsoDate } from "@/lib/dates";
import { MEAL_SLOTS, sumMacros, type Macros, type MealSlot, type Targets } from "@/lib/nutrition";
import type { Tables } from "@/lib/supabase/database.types";
import { rows } from "./query";

const FOOD_COLUMNS =
  "id, name, category, meal_type, serving_label, calories, protein_g, carbs_g, fat_g, price_rm, image_key, is_favourite, is_approximate, is_starter" as const;
const ENTRY_COLUMNS =
  "id, name, logged_on, meal_type, serving_label, servings, calories, protein_g, carbs_g, fat_g, price_rm, total_calories, total_protein_g, total_carbs_g, total_fat_g, is_approximate, note, saved_food_id, meal_plan_id, saved_foods(image_key)" as const;
const PLAN_COLUMNS =
  "id, planned_on, meal_type, position, name, category, serving_label, calories, protein_g, carbs_g, fat_g, price_rm, image_key, is_favourite, is_approximate, note, saved_food_id" as const;

export type Food = Pick<
  Tables<"saved_foods">,
  | "id"
  | "name"
  | "category"
  | "meal_type"
  | "serving_label"
  | "calories"
  | "protein_g"
  | "carbs_g"
  | "fat_g"
  | "price_rm"
  | "image_key"
  | "is_favourite"
  | "is_approximate"
  | "is_starter"
>;

export interface DiaryEntry extends Macros {
  id: string;
  name: string;
  logged_on: IsoDate;
  meal_type: MealSlot;
  serving_label: string;
  servings: number;
  price_rm: number | null;
  is_approximate: boolean;
  note: string | null;
  image_key: string | null;
  meal_plan_id: string | null;
  total: Macros;
}

export type PlannedMeal = Pick<
  Tables<"meal_plans">,
  | "id"
  | "planned_on"
  | "meal_type"
  | "position"
  | "name"
  | "category"
  | "serving_label"
  | "calories"
  | "protein_g"
  | "carbs_g"
  | "fat_g"
  | "price_rm"
  | "image_key"
  | "is_favourite"
  | "is_approximate"
  | "note"
  | "saved_food_id"
> & { logged: boolean };

export const targetsOf = (viewer: Viewer): Targets => ({
  calories: viewer.profile.calorie_target,
  protein_g: viewer.profile.protein_target_g,
  carbs_g: viewer.profile.carbs_target_g,
  fat_g: viewer.profile.fat_target_g,
  water_ml: viewer.profile.water_target_ml,
});

export async function getDiary(viewer: Viewer, date: IsoDate) {
  const data = await rows(
    viewer.supabase
      .from("food_entries")
      .select(ENTRY_COLUMNS)
      .eq("user_id", viewer.userId)
      .eq("logged_on", date)
      .order("created_at"),
    "your food diary",
  );
  const entries: DiaryEntry[] = data.map((row) => ({
    id: row.id,
    name: row.name,
    logged_on: row.logged_on,
    meal_type: row.meal_type,
    serving_label: row.serving_label,
    servings: row.servings,
    calories: row.calories,
    protein_g: row.protein_g,
    carbs_g: row.carbs_g,
    fat_g: row.fat_g,
    price_rm: row.price_rm,
    is_approximate: row.is_approximate,
    note: row.note,
    image_key: row.saved_foods?.image_key ?? null,
    meal_plan_id: row.meal_plan_id,
    total: {
      calories: row.total_calories ?? 0,
      protein_g: row.total_protein_g ?? 0,
      carbs_g: row.total_carbs_g ?? 0,
      fat_g: row.total_fat_g ?? 0,
    },
  }));
  return { entries, totals: sumMacros(entries.map((entry) => entry.total)) };
}

export async function getFoods(viewer: Viewer): Promise<Food[]> {
  return rows(
    viewer.supabase
      .from("saved_foods")
      .select(FOOD_COLUMNS)
      .eq("user_id", viewer.userId)
      .order("is_favourite", { ascending: false })
      .order("name")
      .limit(1000),
    "your saved foods",
  );
}

/** Foods she logged lately, newest first, so the usual choices are one tap away. */
export async function getRecentFoodIds(viewer: Viewer): Promise<string[]> {
  const data = await rows(
    viewer.supabase
      .from("food_entries")
      .select("saved_food_id")
      .eq("user_id", viewer.userId)
      .not("saved_food_id", "is", null)
      .gte("logged_on", addDays(viewer.today, -21))
      .order("created_at", { ascending: false })
      .limit(60),
    "recent foods",
  );
  return [...new Set(data.map((row) => row.saved_food_id).filter((id): id is string => id !== null))].slice(
    0,
    8,
  );
}

export interface RepeatCandidate {
  name: string;
  logged_on: IsoDate;
  serving_label: string;
  calories: number;
}

/** The most recent thing she ate at each meal, from before the day on screen — for one-tap repeats. */
export async function getRepeatCandidates(
  viewer: Viewer,
  date: IsoDate,
): Promise<Partial<Record<MealSlot, RepeatCandidate>>> {
  const data = await rows(
    viewer.supabase
      .from("food_entries")
      .select("name, logged_on, meal_type, serving_label, calories")
      .eq("user_id", viewer.userId)
      .lt("logged_on", date)
      .order("logged_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(60),
    "recent meals",
  );
  const found: Partial<Record<MealSlot, RepeatCandidate>> = {};
  for (const row of data) {
    const slot = row.meal_type as MealSlot;
    if (!found[slot]) {
      found[slot] = {
        name: row.name,
        logged_on: row.logged_on,
        serving_label: row.serving_label,
        calories: row.calories,
      };
    }
    if (MEAL_SLOTS.every((entry) => found[entry])) break;
  }
  return found;
}

const slotOrder = (slot: MealSlot) => MEAL_SLOTS.indexOf(slot);

export async function getPlannedMeals(viewer: Viewer, from: IsoDate, to: IsoDate): Promise<PlannedMeal[]> {
  const [planned, logged] = await Promise.all([
    rows(
      viewer.supabase
        .from("meal_plans")
        .select(PLAN_COLUMNS)
        .eq("user_id", viewer.userId)
        .gte("planned_on", from)
        .lte("planned_on", to)
        .order("planned_on")
        .order("position")
        .order("created_at"),
      "your meal plan",
    ),
    rows(
      viewer.supabase
        .from("food_entries")
        .select("meal_plan_id")
        .eq("user_id", viewer.userId)
        .not("meal_plan_id", "is", null)
        .gte("logged_on", addDays(from, -7))
        .lte("logged_on", addDays(to, 7)),
      "your food diary",
    ),
  ]);
  const done = new Set(logged.map((row) => row.meal_plan_id));
  return planned
    .map((meal) => ({ ...meal, logged: done.has(meal.id) }))
    .sort(
      (a, b) =>
        a.planned_on.localeCompare(b.planned_on) ||
        slotOrder(a.meal_type) - slotOrder(b.meal_type) ||
        a.position - b.position,
    );
}

export const budgetsOf = (viewer: Viewer) => ({
  daily: viewer.profile.daily_budget,
  weekly: viewer.profile.weekly_budget,
  breakfast: viewer.profile.breakfast_budget,
  lunch: viewer.profile.lunch_budget,
  dinner: viewer.profile.dinner_budget,
});
