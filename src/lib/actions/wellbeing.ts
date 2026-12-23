"use server";

import { requirePrimary } from "@/lib/auth/viewer";
import { isoDate, uuid } from "@/lib/validation/common";
import { habitSchema, waterAmount, waterGoal, type HabitInput } from "@/lib/validation/schemas";
import type { ActionResult } from "./result";
import { databaseFailure, done, failure, finishAction, invalid, refreshApp } from "./support";

/* ---- Water -------------------------------------------------------------- */

export async function addWater(amount: number | string, date: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = waterAmount.safeParse(amount);
  if (!parsed.success) return invalid(parsed.error);
  const day = isoDate.safeParse(date);
  if (!day.success || day.data > viewer.today) return failure("Please choose today or an earlier day.");
  const { error } = await viewer.supabase
    .from("water_logs")
    .insert({ user_id: viewer.userId, amount_ml: parsed.data, logged_on: day.data });
  if (error) return databaseFailure(error, "add water");
  return finishAction(viewer);
}

export async function deleteWater(id: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { error } = await viewer.supabase
    .from("water_logs")
    .delete()
    .eq("id", id)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "delete water");
  refreshApp();
  return done();
}

export async function setWaterGoal(goal: number | string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = waterGoal.safeParse(goal);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await viewer.supabase
    .from("profiles")
    .update({ water_target_ml: parsed.data })
    .eq("id", viewer.userId);
  if (error) return databaseFailure(error, "set water goal");
  refreshApp();
  return done();
}

/* ---- Habits ------------------------------------------------------------- */

export async function setHabitDone(habitId: string, date: string, isDone: boolean): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const day = isoDate.safeParse(date);
  if (!uuid.safeParse(habitId).success || !day.success) return failure("Please refresh and try again.");
  if (day.data > viewer.today) return failure("That day hasn't arrived yet.");

  if (!isDone) {
    const { error } = await viewer.supabase
      .from("habit_logs")
      .delete()
      .eq("user_id", viewer.userId)
      .eq("habit_id", habitId)
      .eq("logged_on", day.data);
    if (error) return databaseFailure(error, "undo habit");
    refreshApp();
    return done();
  }
  const { error } = await viewer.supabase
    .from("habit_logs")
    .upsert(
      { user_id: viewer.userId, habit_id: habitId, logged_on: day.data },
      { onConflict: "habit_id,user_id,logged_on", ignoreDuplicates: true },
    );
  if (error) return databaseFailure(error, "complete habit");
  return finishAction(viewer);
}

export async function saveHabit(id: string | null, input: HabitInput): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = habitSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  if (id !== null) {
    const { data, error } = await viewer.supabase
      .from("habit_definitions")
      .update(parsed.data)
      .eq("id", id)
      .eq("user_id", viewer.userId)
      .select("id");
    if (error) return databaseFailure(error, "save habit");
    if (data.length === 0) return failure("That habit is no longer there.");
  } else {
    const { data: last, error: lastError } = await viewer.supabase
      .from("habit_definitions")
      .select("position")
      .eq("user_id", viewer.userId)
      .order("position", { ascending: false })
      .limit(1);
    if (lastError) return databaseFailure(lastError, "find last habit");
    const { error } = await viewer.supabase
      .from("habit_definitions")
      .insert({ ...parsed.data, user_id: viewer.userId, position: (last[0]?.position ?? 0) + 1 });
    if (error) return databaseFailure(error, "add habit");
  }
  refreshApp();
  return done();
}

/** Pausing keeps the history. A paused habit no longer counts towards the weekly percentage. */
export async function setHabitActive(id: string, active: boolean): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { error } = await viewer.supabase
    .from("habit_definitions")
    .update({ is_active: active === true })
    .eq("id", id)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "pause habit");
  refreshApp();
  return done();
}

export async function deleteHabit(id: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { error } = await viewer.supabase
    .from("habit_definitions")
    .delete()
    .eq("id", id)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "delete habit");
  refreshApp();
  return done();
}
