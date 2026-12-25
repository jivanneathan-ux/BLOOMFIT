import "server-only";
import { z } from "zod";
import type { Viewer } from "@/lib/auth/viewer";
import { weekDates, weekdayOf, type IsoDate } from "@/lib/dates";
import type { Database, Tables } from "@/lib/supabase/database.types";
import { totalVolume, type PlannedExercise, type SetResult } from "@/lib/workouts";
import { maybeOne, rows } from "./query";

export interface ProgrammeExercise extends PlannedExercise {
  id: string;
  position: number;
  instructions: string[];
}

export interface ProgrammeDay {
  id: string;
  weekday: number;
  title: string;
  intensity: Tables<"workout_plans">["intensity"];
  note: string | null;
  exercises: ProgrammeExercise[];
}

export type SessionStatus = Tables<"workout_logs">["status"];

export interface SessionSummary {
  id: string;
  title: string;
  performed_on: IsoDate;
  status: SessionStatus;
  duration_seconds: number | null;
  workout_plan_id: string | null;
}

export interface LoggedSet extends SetResult {
  exercise_position: number;
}

export interface WorkoutSession extends SessionSummary {
  readiness: Tables<"workout_logs">["readiness"];
  started_at: string;
  completed_at: string | null;
  energy: number | null;
  note: string | null;
  exercises: PlannedExercise[];
  sets: LoggedSet[];
}

export type PersonalRecord = Database["public"]["Functions"]["personal_records"]["Returns"][number];

/** The snapshot is written by our own code, but it is still parsed on the way out. */
export const snapshotSchema = z.array(
  z.object({
    key: z.string(),
    name: z.string(),
    kind: z.enum(["strength", "bodyweight", "assisted", "timed", "cardio"]),
    muscles: z.array(z.string()).default([]),
    sets: z.number(),
    reps_min: z.number().nullable().default(null),
    reps_max: z.number().nullable().default(null),
    per_side: z.boolean().default(false),
    duration_seconds: z.number().nullable().default(null),
    rest_seconds: z.number().default(60),
    target_weight_kg: z.number().nullable().default(null),
    note: z.string().nullable().default(null),
  }),
);

/** What a session remembers of an exercise, even after the programme changes. */
export const toSnapshot = (row: Tables<"workout_exercises">): PlannedExercise => ({
  key: row.exercise_key,
  name: row.name,
  kind: row.kind,
  muscles: row.muscles,
  sets: row.sets,
  reps_min: row.reps_min,
  reps_max: row.reps_max,
  per_side: row.per_side,
  duration_seconds: row.duration_seconds,
  rest_seconds: row.rest_seconds,
  target_weight_kg: row.target_weight_kg,
  note: row.note,
});

const toPlanned = (row: Tables<"workout_exercises">): ProgrammeExercise => ({
  ...toSnapshot(row),
  id: row.id,
  position: row.position,
  instructions: row.instructions,
});

export async function getProgramme(viewer: Viewer): Promise<ProgrammeDay[]> {
  const data = await rows(
    viewer.supabase
      .from("workout_plans")
      .select("id, weekday, title, intensity, note, workout_exercises(*)")
      .eq("user_id", viewer.userId)
      .order("weekday"),
    "your workout plan",
  );
  return data.map(({ workout_exercises, ...day }) => ({
    ...day,
    exercises: workout_exercises.map(toPlanned).sort((a, b) => a.position - b.position),
  }));
}

const SESSION_COLUMNS = "id, title, performed_on, status, duration_seconds, workout_plan_id" as const;

export async function getWeek(viewer: Viewer, date: IsoDate) {
  const dates = weekDates(date);
  const [programme, sessions] = await Promise.all([
    getProgramme(viewer),
    rows(
      viewer.supabase
        .from("workout_logs")
        .select(SESSION_COLUMNS)
        .eq("user_id", viewer.userId)
        .gte("performed_on", dates[0])
        .lte("performed_on", dates[6])
        .order("started_at"),
      "your sessions",
    ),
  ]);
  return dates.map((day) => ({
    date: day,
    plan: programme.find((entry) => entry.weekday === weekdayOf(day)) ?? null,
    sessions: sessions.filter((session) => session.performed_on === day),
  }));
}
export type WorkoutDay = Awaited<ReturnType<typeof getWeek>>[number];

export const getActiveSession = (viewer: Viewer): Promise<SessionSummary | null> =>
  maybeOne(
    viewer.supabase
      .from("workout_logs")
      .select(SESSION_COLUMNS)
      .eq("user_id", viewer.userId)
      .eq("status", "in_progress")
      .maybeSingle(),
    "your session",
  );

export async function getSession(viewer: Viewer, id: string): Promise<WorkoutSession | null> {
  const { data, error } = await viewer.supabase
    .from("workout_logs")
    .select(
      "*, workout_set_logs(set_number, reps, weight_kg, duration_seconds, reps_in_reserve, exercise_position)",
    )
    .eq("user_id", viewer.userId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load this workout: ${error.message}`);
  if (!data) return null;
  const exercises = snapshotSchema.safeParse(data.exercises);
  return {
    id: data.id,
    title: data.title,
    performed_on: data.performed_on,
    status: data.status,
    duration_seconds: data.duration_seconds,
    workout_plan_id: data.workout_plan_id,
    readiness: data.readiness,
    started_at: data.started_at,
    completed_at: data.completed_at,
    energy: data.energy,
    note: data.note,
    exercises: exercises.success ? exercises.data : [],
    sets: data.workout_set_logs.sort(
      (a, b) => a.exercise_position - b.exercise_position || a.set_number - b.set_number,
    ),
  };
}

export interface LastTime {
  performed_on: IsoDate;
  sets: SetResult[];
}

/** What she did last time, per exercise. */
export async function getLastPerformance(viewer: Viewer, keys: string[]): Promise<Record<string, LastTime>> {
  if (keys.length === 0) return {};
  const data = await rows(
    viewer.supabase.rpc("last_performance", { p_keys: [...new Set(keys)] }),
    "your last session",
  );
  const result: Record<string, LastTime> = {};
  for (const { exercise_key, performed_on, ...set } of data) {
    result[exercise_key] ??= { performed_on, sets: [] };
    result[exercise_key].sets.push(set);
  }
  return result;
}

/** Newest first. */
export async function getPersonalRecords(viewer: Viewer): Promise<PersonalRecord[]> {
  const records = await rows(viewer.supabase.rpc("personal_records"), "your personal bests");
  return records.toSorted(
    (a, b) => b.achieved_on.localeCompare(a.achieved_on) || a.exercise_name.localeCompare(b.exercise_name),
  );
}

export async function getRhythm(viewer: Viewer) {
  const [rhythm] = await rows(viewer.supabase.rpc("workout_rhythm"), "your rhythm");
  return rhythm ?? { current_weeks: 0, best_weeks: 0, weekly_minimum: 3 };
}

export async function getHistory(viewer: Viewer, page: number, perPage = 20) {
  const from = (page - 1) * perPage;
  const { data, count, error } = await viewer.supabase
    .from("workout_logs")
    .select(`${SESSION_COLUMNS}, note, energy, readiness, workout_set_logs(kind, reps, weight_kg)`, {
      count: "exact",
    })
    .eq("user_id", viewer.userId)
    .eq("status", "completed")
    .order("performed_on", { ascending: false })
    .order("completed_at", { ascending: false })
    .range(from, from + perPage - 1);
  // Asking for a page past the end is not a problem worth an error screen.
  if (error && error.code !== "PGRST103") throw new Error(`Could not load your history: ${error.message}`);
  return {
    total: count ?? 0,
    pages: Math.max(1, Math.ceil((count ?? 0) / perPage)),
    sessions: (data ?? []).map(({ workout_set_logs, ...session }) => ({
      ...session,
      sets: workout_set_logs.length,
      volume: totalVolume(workout_set_logs),
    })),
  };
}
export type HistorySession = Awaited<ReturnType<typeof getHistory>>["sessions"][number];

export async function getExerciseHistory(viewer: Viewer, key: string) {
  const data = await rows(
    viewer.supabase
      .from("workout_set_logs")
      .select(
        "set_number, reps, weight_kg, duration_seconds, reps_in_reserve, performed_on, workout_log_id, workout_logs!inner(status)",
      )
      .eq("user_id", viewer.userId)
      .eq("exercise_key", key)
      .eq("workout_logs.status", "completed")
      .order("performed_on", { ascending: false })
      .order("set_number")
      .limit(300),
    "this exercise's history",
  );
  const sessions = new Map<string, { id: string; date: IsoDate; sets: SetResult[] }>();
  for (const row of data) {
    const session = sessions.get(row.workout_log_id) ?? {
      id: row.workout_log_id,
      date: row.performed_on,
      sets: [],
    };
    session.sets.push(row);
    sessions.set(row.workout_log_id, session);
  }
  return [...sessions.values()];
}

/** Her version of an exercise from the programme, which may differ from the library. */
export async function getProgrammeExercise(viewer: Viewer, key: string): Promise<ProgrammeExercise | null> {
  const [row] = await rows(
    viewer.supabase
      .from("workout_exercises")
      .select("*")
      .eq("user_id", viewer.userId)
      .eq("exercise_key", key)
      .order("updated_at", { ascending: false })
      .limit(1),
    "this exercise",
  );
  return row ? toPlanned(row) : null;
}
