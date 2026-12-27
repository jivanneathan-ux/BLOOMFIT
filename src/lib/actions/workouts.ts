"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requirePrimary, type Viewer } from "@/lib/auth/viewer";
import { getConnection } from "@/lib/data/notes";
import { getSession, toSnapshot } from "@/lib/data/workouts";
import { EXERCISE_LIBRARY, exerciseKeyFromName } from "@/lib/exercise-library";
import type { PlannedExercise } from "@/lib/workouts";
import { CARE_STEPS, careDueAt, isCareStep } from "@/lib/aftercare";
import { adaptForReadiness, normalizeExerciseNotes } from "@/lib/workouts";
import { uuid } from "@/lib/validation/common";
import {
  exerciseNotesSchema,
  exerciseSchema,
  finishSchema,
  planDaySchema,
  readinessSchema,
  setSchema,
  type ExerciseInput,
  type SetInput,
} from "@/lib/validation/schemas";
import type { ActionResult } from "./result";
import { collectRewards, databaseFailure, done, failure, invalid, refreshApp, success } from "./support";

const STALE = "Please refresh and try again.";

/* ---- Sessions ----------------------------------------------------------- */

/** Starts today's session from a programme day, or returns to the one already open. */
export async function startWorkout(planId: string, feeling: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const readiness = readinessSchema.safeParse(feeling);
  if (!uuid.safeParse(planId).success || !readiness.success) return failure(STALE);

  const active = await viewer.supabase
    .from("workout_logs")
    .select("id")
    .eq("user_id", viewer.userId)
    .eq("status", "in_progress")
    .maybeSingle();
  if (active.error) return databaseFailure(active.error, "find active workout");
  if (active.data) redirect(`/workouts/session/${active.data.id}`);

  const plan = await viewer.supabase
    .from("workout_plans")
    .select("id, title, workout_exercises(*)")
    .eq("id", planId)
    .eq("user_id", viewer.userId)
    .maybeSingle();
  if (plan.error) return databaseFailure(plan.error, "find workout plan");
  if (!plan.data) return failure("That workout is no longer in your plan.");

  const exercises: PlannedExercise[] = adaptForReadiness(
    plan.data.workout_exercises.sort((a, b) => a.position - b.position).map(toSnapshot),
    readiness.data,
  );
  if (exercises.length === 0) return failure("Add an exercise to this day first.");

  const { data, error } = await viewer.supabase
    .from("workout_logs")
    .insert({
      user_id: viewer.userId,
      workout_plan_id: plan.data.id,
      title: plan.data.title,
      performed_on: viewer.today,
      readiness: readiness.data,
      exercises: exercises.map((exercise) => ({ ...exercise })),
    })
    .select("id")
    .single();
  if (error) return databaseFailure(error, "start workout");
  refreshApp();
  redirect(`/workouts/session/${data.id}`);
}

async function loadOpenSession(viewer: Viewer, id: string) {
  if (!uuid.safeParse(id).success) return null;
  const session = await getSession(viewer, id);
  return session?.status === "in_progress" ? session : null;
}

const toRow = (
  viewer: Viewer,
  session: { id: string; performed_on: string; exercises: PlannedExercise[] },
  set: z.output<typeof setSchema>,
) => {
  const exercise = session.exercises[set.exercise_position];
  if (!exercise) return null;
  return {
    ...set,
    user_id: viewer.userId,
    workout_log_id: session.id,
    exercise_key: exercise.key,
    exercise_name: exercise.name,
    kind: exercise.kind,
    performed_on: session.performed_on,
  };
};

const SET_KEY = "workout_log_id,user_id,exercise_position,set_number";

export async function logSet(sessionId: string, input: SetInput): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = setSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const session = await loadOpenSession(viewer, sessionId);
  const row = session && toRow(viewer, session, parsed.data);
  if (!row) return failure("This workout is already finished.");
  const { error } = await viewer.supabase.from("workout_set_logs").upsert(row, { onConflict: SET_KEY });
  // No refresh here: the player keeps its own state, and typing must never be interrupted.
  return error ? databaseFailure(error, "log set") : done();
}

/** Swaps one exercise in an open session for another of the same kind, e.g. when equipment is busy. Logged sets stay put; the plan is untouched. */
export async function swapExercise(
  sessionId: string,
  positionInput: number,
  newKeyInput: string,
): Promise<ActionResult<string>> {
  const viewer = await requirePrimary();
  const parsed = z
    .tuple([uuid, z.int().min(0).max(60), z.string().min(1).max(80)])
    .safeParse([sessionId, positionInput, newKeyInput]);
  if (!parsed.success) return failure(STALE);
  const [id, position, newKey] = parsed.data;

  const session = await loadOpenSession(viewer, id);
  if (!session) return failure("This workout is already finished.");
  const current = session.exercises[position];
  if (!current) return failure(STALE);

  const candidate = EXERCISE_LIBRARY.get(newKey);
  if (
    !candidate ||
    candidate.key === current.key ||
    candidate.kind !== current.kind ||
    !candidate.muscles.some((muscle) => current.muscles.includes(muscle))
  ) {
    return failure("That swap is not available for this exercise.");
  }

  const swapped: PlannedExercise = {
    ...current,
    key: candidate.key,
    name: candidate.name,
    muscles: candidate.muscles,
  };
  const exercises = session.exercises.map((exercise, at) => (at === position ? swapped : exercise));

  const { error } = await viewer.supabase
    .from("workout_logs")
    .update({ exercises: exercises.map((exercise) => ({ ...exercise })) })
    .eq("id", id)
    .eq("user_id", viewer.userId)
    .eq("status", "in_progress");
  if (error) return databaseFailure(error, "swap exercise");
  refreshApp();
  return success(candidate.name);
}

export async function removeSet(
  sessionId: string,
  exercisePosition: number,
  setNumber: number,
): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = z
    .tuple([uuid, z.int().min(0).max(60), z.int().min(1).max(20)])
    .safeParse([sessionId, exercisePosition, setNumber]);
  if (!parsed.success) return failure(STALE);
  const { error } = await viewer.supabase
    .from("workout_set_logs")
    .delete()
    .eq("user_id", viewer.userId)
    .eq("workout_log_id", sessionId)
    .eq("exercise_position", exercisePosition)
    .eq("set_number", setNumber);
  return error ? databaseFailure(error, "remove set") : done();
}

export interface FinishedWorkout {
  records: { name: string; weight_kg: number }[];
}

/** Saves every set again, so nothing is lost when the gym's signal dropped earlier. */
export async function finishWorkout(
  sessionId: string,
  input: z.input<typeof finishSchema>,
): Promise<ActionResult<FinishedWorkout>> {
  const viewer = await requirePrimary();
  const parsed = finishSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const session = await loadOpenSession(viewer, sessionId);
  if (!session) return failure("This workout is already finished.");

  const rows = parsed.data.sets.map((set) => toRow(viewer, session, set)).filter((row) => row !== null);
  if (rows.length === 0) return failure("Tick at least one set first, or discard this workout.");

  const { data: before, error: recordsError } = await viewer.supabase.rpc("personal_records");
  if (recordsError) return databaseFailure(recordsError, "load records");

  const saved = await viewer.supabase.from("workout_set_logs").upsert(rows, { onConflict: SET_KEY });
  if (saved.error) return databaseFailure(saved.error, "save sets");

  // Sets she unticked while the signal was gone are still stored, so they are cleared now.
  const kept = new Set(rows.map((row) => `${row.exercise_position}:${row.set_number}`));
  const unticked = session.sets.filter((set) => !kept.has(`${set.exercise_position}:${set.set_number}`));
  const cleared = await Promise.all(
    unticked.map((set) =>
      viewer.supabase
        .from("workout_set_logs")
        .delete()
        .eq("user_id", viewer.userId)
        .eq("workout_log_id", session.id)
        .eq("exercise_position", set.exercise_position)
        .eq("set_number", set.set_number),
    ),
  );
  const failed = cleared.find((result) => result.error);
  if (failed?.error) return databaseFailure(failed.error, "clear unticked sets");

  const finishedAt = new Date();
  const finished = await viewer.supabase
    .from("workout_logs")
    .update({
      status: "completed",
      completed_at: finishedAt.toISOString(),
      duration_seconds: parsed.data.duration_seconds,
      energy: parsed.data.energy,
      note: parsed.data.note,
      exercise_notes: parsed.data.exercise_notes,
    })
    .eq("id", session.id)
    .eq("user_id", viewer.userId)
    .eq("status", "in_progress")
    .select("id");
  if (finished.error) return databaseFailure(finished.error, "finish workout");
  if (finished.data.length === 0) return failure("This workout is already finished.");

  // A record needs something to beat, so the first time is never called a record.
  const best = new Map(before.map((record) => [record.exercise_key, record.best_weight_kg]));
  const records = session.exercises.flatMap((exercise, position) => {
    if (exercise.kind !== "strength") return [];
    const previous = best.get(exercise.key);
    const heaviest = Math.max(
      0,
      ...rows.filter((row) => row.exercise_position === position).map((row) => row.weight_kg ?? 0),
    );
    return previous && heaviest > previous ? [{ name: exercise.name, weight_kg: heaviest }] : [];
  });

  // The aftercare sequence (shower, eat, water, rest) starts now. Best effort:
  // a failed schedule must never spoil a finished workout.
  const care = await viewer.supabase.from("workout_care_reminders").insert(
    CARE_STEPS.map((step) => ({
      user_id: viewer.userId,
      workout_log_id: session.id,
      step,
      due_at: careDueAt(finishedAt, step).toISOString(),
    })),
  );
  if (care.error) console.error("[bloomfit] schedule aftercare", care.error.code, care.error.message);

  const earned = await collectRewards(viewer);
  refreshApp();
  return success({ records }, earned);
}

/** Ticks an aftercare step off her card (or unticks it). Hers alone, like the workout. */
export async function setCareStepDone(
  sessionId: string,
  stepInput: string,
  doneStep: boolean,
): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = z.tuple([uuid, z.string(), z.boolean()]).safeParse([sessionId, stepInput, doneStep]);
  if (!parsed.success || !isCareStep(parsed.data[1])) return failure(STALE);
  const [id, step, isDone] = parsed.data;
  const { error } = await viewer.supabase
    .from("workout_care_reminders")
    .update({ done_at: isDone ? new Date().toISOString() : null })
    .eq("user_id", viewer.userId)
    .eq("workout_log_id", id)
    .eq("step", step);
  return error ? databaseFailure(error, "save aftercare step") : done();
}

/** Saves (or clears) the reminder against one exercise in a session. */
export async function saveExerciseNote(
  sessionId: string,
  positionInput: number,
  note: string,
): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = z
    .tuple([uuid, z.int().min(0).max(60), z.string().max(500)])
    .safeParse([sessionId, positionInput, note]);
  if (!parsed.success) return failure(STALE);
  const [id, position, rawNote] = parsed.data;
  const cleaned = exerciseNotesSchema.safeParse({ [position]: rawNote });
  if (!cleaned.success) return invalid(cleaned.error);

  const session = await getSession(viewer, id);
  if (!session || !session.exercises[position]) return failure(STALE);
  const notes = normalizeExerciseNotes(session.exercise_notes);
  const value = cleaned.data[String(position)];
  if (value) notes[String(position)] = value;
  else delete notes[String(position)];

  const { error } = await viewer.supabase
    .from("workout_logs")
    .update({ exercise_notes: notes })
    .eq("id", id)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "save exercise note");
  refreshApp();
  return done();
}

export async function saveSessionNote(sessionId: string, note: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = finishSchema.shape.note.safeParse(note);
  if (!parsed.success) return invalid(parsed.error);
  if (!uuid.safeParse(sessionId).success) return failure(STALE);
  const { error } = await viewer.supabase
    .from("workout_logs")
    .update({ note: parsed.data })
    .eq("id", sessionId)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "save workout note");
  refreshApp();
  return done();
}

export interface SessionCheer {
  id: string;
  title: string | null;
  body: string;
  created_at: string;
  sender_name: string;
}

/**
 * Notes that became deliverable since `since` — cheers sent while she trains,
 * and scheduled notes whose time arrived mid-workout. Reading them here counts
 * as seen, so they are quietly marked read without refreshing her player.
 */
export async function getSessionCheers(
  sessionId: string,
  since: string,
): Promise<ActionResult<SessionCheer[]>> {
  const viewer = await requirePrimary();
  const parsed = z.tuple([uuid, z.iso.datetime({ offset: true })]).safeParse([sessionId, since]);
  if (!parsed.success) return failure(STALE);
  const [id, cursor] = parsed.data;

  const session = await getSession(viewer, id);
  if (!session || session.status !== "in_progress") return success([]);

  const [{ data, error }, connection] = await Promise.all([
    viewer.supabase
      .from("personal_messages")
      .select("id, title, body, created_at")
      .eq("recipient_id", viewer.userId)
      .neq("sender_id", viewer.userId)
      .gte("deliver_at", cursor)
      .lte("deliver_at", new Date().toISOString())
      .order("deliver_at", { ascending: true })
      .limit(5),
    getConnection(viewer),
  ]);
  if (error) return databaseFailure(error, "load cheers");

  const cheers: SessionCheer[] = (data ?? []).map((note) => ({
    ...note,
    sender_name: connection?.partner_name ?? "He",
  }));
  if (cheers.length > 0) {
    await viewer.supabase.from("message_states").upsert(
      cheers.map((cheer) => ({
        message_id: cheer.id,
        user_id: viewer.userId,
        read_at: new Date().toISOString(),
      })),
      { onConflict: "message_id,user_id" },
    );
  }
  return success(cheers);
}

/** Discards an unfinished session, or removes one from the history. Its page is gone afterwards, so it leaves too. */
export async function deleteWorkout(sessionId: string, from: "session" | "history"): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(sessionId).success) return failure(STALE);
  const { error } = await viewer.supabase
    .from("workout_logs")
    .delete()
    .eq("id", sessionId)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "delete workout");
  refreshApp();
  redirect(from === "history" ? "/workouts/history" : "/workouts");
}

/* ---- Programme ---------------------------------------------------------- */

export async function savePlanDay(
  planId: string,
  input: z.input<typeof planDaySchema>,
): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = planDaySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!uuid.safeParse(planId).success) return failure(STALE);
  const { error } = await viewer.supabase
    .from("workout_plans")
    .update(parsed.data)
    .eq("id", planId)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "save plan day");
  refreshApp();
  return done();
}

export async function saveExercise(
  planId: string,
  exerciseId: string | null,
  input: ExerciseInput,
): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = exerciseSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (!uuid.safeParse(planId).success) return failure(STALE);

  // Only the fields that make sense for this kind are kept.
  const timed = parsed.data.kind === "timed" || parsed.data.kind === "cardio";
  const values = {
    ...parsed.data,
    exercise_key: exerciseKeyFromName(parsed.data.name),
    reps_min: timed ? null : (parsed.data.reps_min ?? parsed.data.reps_max),
    reps_max: timed ? null : (parsed.data.reps_max ?? parsed.data.reps_min),
    duration_seconds: timed ? (parsed.data.duration_seconds ?? 30) : null,
    target_weight_kg:
      parsed.data.kind === "strength" || parsed.data.kind === "assisted"
        ? parsed.data.target_weight_kg
        : null,
  };

  if (exerciseId !== null) {
    const { data, error } = await viewer.supabase
      .from("workout_exercises")
      .update(values)
      .eq("id", exerciseId)
      .eq("user_id", viewer.userId)
      .select("id");
    if (error) return databaseFailure(error, "save exercise");
    if (data.length === 0) return failure("That exercise is no longer in your plan.");
  } else {
    const { data: last, error: lastError } = await viewer.supabase
      .from("workout_exercises")
      .select("position")
      .eq("user_id", viewer.userId)
      .eq("workout_plan_id", planId)
      .order("position", { ascending: false })
      .limit(1);
    if (lastError) return databaseFailure(lastError, "find last exercise");
    const { error } = await viewer.supabase.from("workout_exercises").insert({
      ...values,
      user_id: viewer.userId,
      workout_plan_id: planId,
      position: (last[0]?.position ?? 0) + 1,
    });
    if (error) return databaseFailure(error, "add exercise");
  }
  refreshApp();
  return done();
}

export async function deleteExercise(exerciseId: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(exerciseId).success) return failure(STALE);
  const { error } = await viewer.supabase
    .from("workout_exercises")
    .delete()
    .eq("id", exerciseId)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "delete exercise");
  refreshApp();
  return done();
}

/** Stores a new order for one day. Ids that are not hers simply match nothing. */
export async function reorderExercises(planId: string, orderedIds: string[]): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = z
    .object({ planId: uuid, ids: z.array(uuid).min(1).max(30) })
    .safeParse({ planId, ids: orderedIds });
  if (!parsed.success) return failure(STALE);
  const results = await Promise.all(
    parsed.data.ids.map((id, index) =>
      viewer.supabase
        .from("workout_exercises")
        .update({ position: index + 1 })
        .eq("id", id)
        .eq("workout_plan_id", planId)
        .eq("user_id", viewer.userId),
    ),
  );
  const failed = results.find((result) => result.error);
  if (failed?.error) return databaseFailure(failed.error, "reorder exercises");
  refreshApp();
  return done();
}
