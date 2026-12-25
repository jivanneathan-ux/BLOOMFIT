"use server";

import { requirePrimary } from "@/lib/auth/viewer";
import { startOfWeek } from "@/lib/dates";
import { isoDate, mealSlot, uuid } from "@/lib/validation/common";
import {
  diaryEntrySchema,
  foodSchema,
  plannedMealSchema,
  type DiaryEntryInput,
  type FoodInput,
  type PlannedMealInput,
} from "@/lib/validation/schemas";
import type { ActionResult } from "./result";
import { databaseFailure, done, failure, finishAction, invalid, refreshApp, success } from "./support";

/* ---- Diary -------------------------------------------------------------- */

export async function addDiaryEntry(
  input: DiaryEntryInput,
  options: { saveFood?: boolean } = {},
): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = diaryEntrySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const entry = parsed.data;

  if (options.saveFood && !entry.saved_food_id) {
    const { data, error } = await viewer.supabase
      .from("saved_foods")
      .insert({
        user_id: viewer.userId,
        name: entry.name,
        meal_type: entry.meal_type,
        serving_label: entry.serving_label,
        calories: entry.calories,
        protein_g: entry.protein_g,
        carbs_g: entry.carbs_g,
        fat_g: entry.fat_g,
        price_rm: entry.price_rm,
        is_approximate: entry.is_approximate,
      })
      .select("id")
      .single();
    if (error) return databaseFailure(error, "save food");
    entry.saved_food_id = data.id;
  }

  const { error } = await viewer.supabase.from("food_entries").insert({ ...entry, user_id: viewer.userId });
  if (error) return databaseFailure(error, "add diary entry");
  return finishAction(viewer);
}

export async function updateDiaryEntry(id: string, input: DiaryEntryInput): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = diaryEntrySchema.safeParse(input);
  if (!parsed.success || !uuid.safeParse(id).success)
    return parsed.success ? failure("Please refresh and try again.") : invalid(parsed.error);
  const { data, error } = await viewer.supabase
    .from("food_entries")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", viewer.userId)
    .select("id");
  if (error) return databaseFailure(error, "update diary entry");
  if (data.length === 0) return failure("That entry is no longer there.");
  return finishAction(viewer);
}

export async function deleteDiaryEntry(id: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { error } = await viewer.supabase
    .from("food_entries")
    .delete()
    .eq("id", id)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "delete diary entry");
  refreshApp();
  return done();
}

/* ---- Saved foods -------------------------------------------------------- */

export async function saveFood(id: string | null, input: FoodInput): Promise<ActionResult<string>> {
  const viewer = await requirePrimary();
  const parsed = foodSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const query =
    id === null
      ? viewer.supabase.from("saved_foods").insert({ ...parsed.data, user_id: viewer.userId })
      : viewer.supabase.from("saved_foods").update(parsed.data).eq("id", id).eq("user_id", viewer.userId);
  const { data, error } = await query.select("id").maybeSingle();
  if (error) return databaseFailure(error, "save food");
  if (!data) return failure("That food is no longer there.");
  refreshApp();
  return success(data.id);
}

export async function deleteFood(id: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { error } = await viewer.supabase
    .from("saved_foods")
    .delete()
    .eq("id", id)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "delete food");
  refreshApp();
  return done();
}

export async function setFoodFavourite(id: string, favourite: boolean): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { error } = await viewer.supabase
    .from("saved_foods")
    .update({ is_favourite: favourite === true })
    .eq("id", id)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "favourite food");
  refreshApp();
  return done();
}

/* ---- Meal planner ------------------------------------------------------- */

/** Adds a meal, or replaces the one with this id while keeping its place in the week. */
export async function savePlannedMeal(id: string | null, input: PlannedMealInput): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = plannedMealSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  // The picture and heart follow the saved food, and disappear when a different meal takes the place.
  let image_key: string | null = null;
  let is_favourite = false;
  if (parsed.data.saved_food_id) {
    const { data, error } = await viewer.supabase
      .from("saved_foods")
      .select("image_key, is_favourite")
      .eq("id", parsed.data.saved_food_id)
      .eq("user_id", viewer.userId)
      .maybeSingle();
    if (error) return databaseFailure(error, "find saved food");
    if (!data) return failure("That saved food is no longer there.");
    image_key = data.image_key;
    is_favourite = data.is_favourite;
  }

  const row = { ...parsed.data, image_key, is_favourite };
  if (id !== null) {
    if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
    const before = await viewer.supabase
      .from("meal_plans")
      .select("name")
      .eq("id", id)
      .eq("user_id", viewer.userId)
      .maybeSingle();
    if (before.error) return databaseFailure(before.error, "find planned meal");
    if (before.data && before.data.name !== row.name) {
      // What she already ate stays in the diary, but the new meal is not eaten yet.
      const unlinked = await viewer.supabase
        .from("food_entries")
        .update({ meal_plan_id: null })
        .eq("user_id", viewer.userId)
        .eq("meal_plan_id", id);
      if (unlinked.error) return databaseFailure(unlinked.error, "unlink diary entry");
    }
  }
  const { data, error } = await (
    id === null
      ? viewer.supabase.from("meal_plans").insert({ ...row, user_id: viewer.userId })
      : viewer.supabase.from("meal_plans").update(row).eq("id", id).eq("user_id", viewer.userId)
  ).select("id");
  if (error) return databaseFailure(error, "save planned meal");
  if (data.length === 0) return failure("That meal is no longer in your plan.");
  refreshApp();
  return done();
}

export async function deletePlannedMeal(id: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { error } = await viewer.supabase
    .from("meal_plans")
    .delete()
    .eq("id", id)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "delete planned meal");
  refreshApp();
  return done();
}

/** Hearts a planned meal, and the saved food behind it so it shows up first next time. */
export async function setMealFavourite(id: string, favourite: boolean): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { data, error } = await viewer.supabase
    .from("meal_plans")
    .update({ is_favourite: favourite === true })
    .eq("id", id)
    .eq("user_id", viewer.userId)
    .select("saved_food_id")
    .maybeSingle();
  if (error) return databaseFailure(error, "favourite meal");
  if (data?.saved_food_id) {
    const food = await viewer.supabase
      .from("saved_foods")
      .update({ is_favourite: favourite === true })
      .eq("id", data.saved_food_id)
      .eq("user_id", viewer.userId);
    if (food.error) return databaseFailure(food.error, "favourite food");
  }
  refreshApp();
  return done();
}

export async function logPlannedMeal(id: string, date: string, slot?: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const day = isoDate.safeParse(date);
  if (!uuid.safeParse(id).success || !day.success) return failure("Please refresh and try again.");

  const { data: meal, error } = await viewer.supabase
    .from("meal_plans")
    .select("*")
    .eq("id", id)
    .eq("user_id", viewer.userId)
    .maybeSingle();
  if (error) return databaseFailure(error, "find planned meal");
  if (!meal) return failure("That meal is no longer in your plan.");

  const chosen = mealSlot.safeParse(slot);
  const inserted = await viewer.supabase.from("food_entries").insert({
    user_id: viewer.userId,
    logged_on: day.data,
    meal_type: chosen.success ? chosen.data : meal.meal_type,
    name: meal.name,
    serving_label: meal.serving_label,
    servings: 1,
    calories: meal.calories,
    protein_g: meal.protein_g,
    carbs_g: meal.carbs_g,
    fat_g: meal.fat_g,
    price_rm: meal.price_rm,
    is_approximate: meal.is_approximate,
    saved_food_id: meal.saved_food_id,
    meal_plan_id: meal.id,
  });
  if (inserted.error) return databaseFailure(inserted.error, "log planned meal");
  return finishAction(viewer);
}

/** Copies the most recent entry for a meal slot onto the chosen day, servings and all. */
export async function repeatMeal(date: string, slotInput: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const day = isoDate.safeParse(date);
  const slot = mealSlot.safeParse(slotInput);
  if (!day.success || !slot.success) return failure("Please refresh and try again.");

  const { data: source, error } = await viewer.supabase
    .from("food_entries")
    .select(
      "name, serving_label, servings, calories, protein_g, carbs_g, fat_g, price_rm, is_approximate, note, saved_food_id",
    )
    .eq("user_id", viewer.userId)
    .eq("meal_type", slot.data)
    .lt("logged_on", day.data)
    .order("logged_on", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return databaseFailure(error, "find last meal");
  if (!source) return failure("Nothing to repeat yet for that meal.");

  const { error: inserted } = await viewer.supabase.from("food_entries").insert({
    user_id: viewer.userId,
    logged_on: day.data,
    meal_type: slot.data,
    name: source.name,
    serving_label: source.serving_label,
    servings: source.servings,
    calories: source.calories,
    protein_g: source.protein_g,
    carbs_g: source.carbs_g,
    fat_g: source.fat_g,
    price_rm: source.price_rm,
    is_approximate: source.is_approximate,
    note: source.note,
    saved_food_id: source.saved_food_id,
    meal_plan_id: null,
  });
  if (inserted) return databaseFailure(inserted, "repeat meal");
  return finishAction(viewer);
}

/** Fills only the empty places in a week, using favourites first. */
export async function fillMealWeek(date: string): Promise<ActionResult<number>> {
  const viewer = await requirePrimary();
  const day = isoDate.safeParse(date);
  if (!day.success) return failure("Please choose a valid week.");
  const { data, error } = await viewer.supabase.rpc("fill_meal_week", {
    p_week_start: startOfWeek(day.data),
  });
  if (error) return databaseFailure(error, "fill meal week");
  refreshApp();
  return success(data ?? 0);
}

export async function copyMealWeek(from: string, to: string): Promise<ActionResult<number>> {
  const viewer = await requirePrimary();
  const source = isoDate.safeParse(from);
  const target = isoDate.safeParse(to);
  if (!source.success || !target.success) return failure("Please choose a valid week.");
  const { data, error } = await viewer.supabase.rpc("copy_meal_week", {
    p_from: startOfWeek(source.data),
    p_to: startOfWeek(target.data),
  });
  if (error) return databaseFailure(error, "copy meal week");
  refreshApp();
  return success(data ?? 0);
}
