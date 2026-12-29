import "server-only";
import { z } from "zod";
import type { Viewer } from "@/lib/auth/viewer";
import { addDays, startOfWeek, weekDates, weekdayOf, type IsoDate } from "@/lib/dates";
import {
  summarizeWeightProgress,
  WEIGHT_REVIEW_WEEKS,
  type WeightProgressSummary,
} from "@/lib/weight-progress";
import type { Database, Tables } from "@/lib/supabase/database.types";
import { CARE_STEPS, type CareStep } from "@/lib/aftercare";
import {
  exerciseNoteFor,
  normalizeExerciseNotes,
  totalVolume,
  type ExerciseNotes,
  type PlannedExercise,
  type SetResult,
} from "@/lib/workouts";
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
  exercise_notes: ExerciseNotes;
  exercises: PlannedExercise[];
  sets: LoggedSet[];
}

export type PersonalRecord = Database["public"]["Functions"]["personal_records"]["Returns"][number];

export interface CareReminder {
  step: CareStep;
  due_at: string;
  done_at: string | null;
}

/** Her aftercare steps for one finished workout, in sequence order. */
export async function getCareReminders(viewer: Viewer, sessionId: string): Promise<CareReminder[]> {
  const data = await rows(
    viewer.supabase
      .from("workout_care_reminders")
      .select("step, due_at, done_at")
      .eq("user_id", viewer.userId)
      .eq("workout_log_id", sessionId),
    "your aftercare steps",
  );
  const byStep = new Map(data.map((row) => [row.step, row]));
  return CARE_STEPS.flatMap((step) => {
    const row = byStep.get(step);
    return row ? [{ step, due_at: row.due_at, done_at: row.done_at }] : [];
  });
}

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
    exercise_notes: normalizeExerciseNotes(data.exercise_notes),
    exercises: exercises.success ? exercises.data : [],
    sets: data.workout_set_logs.sort(
      (a, b) => a.exercise_position - b.exercise_position || a.set_number - b.set_number,
    ),
  };
}

export interface LastTime {
  performed_on: IsoDate;
  sets: SetResult[];
  /** The reminder she left against this exercise at her last session, if any. */
  note: string | null;
  /** Sets from her two most recent sessions, newest first, for the heavier-weight rule. */
  recent_sessions: SetResult[][];
}

/**
 * What she did last time, per exercise. Each exercise asks for its own recent
 * sessions so a frequently trained movement cannot crowd out a rarer one.
 */
export async function getLastPerformance(viewer: Viewer, keys: string[]): Promise<Record<string, LastTime>> {
  const unique = [...new Set(keys)];
  if (unique.length === 0) return {};

  const perExercise = await Promise.all(
    unique.map(async (key) => {
      const data = await rows(
        viewer.supabase
          .from("workout_set_logs")
          .select(
            "set_number, reps, weight_kg, duration_seconds, reps_in_reserve, performed_on, workout_log_id, exercise_position, workout_logs!inner(status, completed_at, exercise_notes)",
          )
          .eq("user_id", viewer.userId)
          .eq("exercise_key", key)
          .eq("workout_logs.status", "completed")
          .order("performed_on", { ascending: false })
          .order("exercise_position")
          .order("set_number")
          .limit(120),
        "your last sessions",
      );

      const sessions = new Map<
        string,
        {
          performed_on: IsoDate;
          completed_at: string | null;
          notes: ExerciseNotes;
          byPosition: Map<number, SetResult[]>;
        }
      >();
      for (const row of data) {
        const session = sessions.get(row.workout_log_id) ?? {
          performed_on: row.performed_on,
          completed_at: row.workout_logs.completed_at,
          notes: normalizeExerciseNotes(row.workout_logs.exercise_notes),
          byPosition: new Map<number, SetResult[]>(),
        };
        const sets = session.byPosition.get(row.exercise_position) ?? [];
        sets.push({
          set_number: row.set_number,
          reps: row.reps,
          weight_kg: row.weight_kg,
          duration_seconds: row.duration_seconds,
          reps_in_reserve: row.reps_in_reserve,
        });
        session.byPosition.set(row.exercise_position, sets);
        sessions.set(row.workout_log_id, session);
      }

      const ordered = [...sessions.values()].sort(
        (a, b) =>
          b.performed_on.localeCompare(a.performed_on) ||
          (b.completed_at ?? "").localeCompare(a.completed_at ?? ""),
      );
      const latest = ordered[0];
      if (!latest) return null;
      const latestPosition = latest.byPosition.keys().next().value as number | undefined;
      if (latestPosition === undefined) return null;
      const last: LastTime = {
        performed_on: latest.performed_on,
        sets: latest.byPosition.get(latestPosition) ?? [],
        note: exerciseNoteFor(latest.notes, latestPosition),
        recent_sessions: ordered.slice(0, 2).map((session) => {
          const position = session.byPosition.keys().next().value as number | undefined;
          return position === undefined ? [] : (session.byPosition.get(position) ?? []);
        }),
      };
      return [key, last] as const;
    }),
  );
  return Object.fromEntries(perExercise.filter((entry) => entry !== null));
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
    .select(
      `${SESSION_COLUMNS}, note, exercise_notes, energy, readiness, workout_set_logs(kind, reps, weight_kg)`,
      {
        count: "exact",
      },
    )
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
    sessions: (data ?? []).map(({ workout_set_logs, exercise_notes, ...session }) => ({
      ...session,
      exercise_notes: normalizeExerciseNotes(exercise_notes),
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
        "set_number, reps, weight_kg, duration_seconds, reps_in_reserve, performed_on, workout_log_id, exercise_position, workout_logs!inner(status, exercise_notes)",
      )
      .eq("user_id", viewer.userId)
      .eq("exercise_key", key)
      .eq("workout_logs.status", "completed")
      .order("performed_on", { ascending: false })
      .order("exercise_position")
      .order("set_number")
      .limit(300),
    "this exercise's history",
  );
  const sessions = new Map<string, { id: string; date: IsoDate; sets: SetResult[]; note: string | null }>();
  for (const row of data) {
    const session = sessions.get(row.workout_log_id) ?? {
      id: row.workout_log_id,
      date: row.performed_on,
      sets: [],
      note: exerciseNoteFor(normalizeExerciseNotes(row.workout_logs.exercise_notes), row.exercise_position),
    };
    session.sets.push({
      set_number: row.set_number,
      reps: row.reps,
      weight_kg: row.weight_kg,
      duration_seconds: row.duration_seconds,
      reps_in_reserve: row.reps_in_reserve,
    });
    sessions.set(row.workout_log_id, session);
  }
  return [...sessions.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Every logged set of the last six calendar weeks, summed up as: total kg she
 * carried each week, and for each weighted exercise her heaviest set this
 * week against last week. The hard sums live in `weight-progress` so they can
 * be tested without a database.
 */
export async function getWeightProgress(viewer: Viewer, today: IsoDate): Promise<WeightProgressSummary> {
  const thisWeekStart = startOfWeek(today);
  const from = addDays(thisWeekStart, -7 * (WEIGHT_REVIEW_WEEKS - 1));
  const data = await rows(
    viewer.supabase
      .from("workout_set_logs")
      .select(
        "exercise_key, exercise_name, kind, performed_on, reps, weight_kg, workout_log_id, exercise_position, workout_logs!inner(status)",
      )
      .eq("user_id", viewer.userId)
      .eq("workout_logs.status", "completed")
      .gte("performed_on", from)
      .lte("performed_on", addDays(thisWeekStart, 6))
      .order("performed_on")
      .limit(2500),
    "your recent weights",
  );
  return summarizeWeightProgress(data, today);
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
