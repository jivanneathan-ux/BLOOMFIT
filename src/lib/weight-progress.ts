import { addDays, startOfWeek, type IsoDate } from "./dates";
import { round } from "./utils";
import { usesWeight, type ExerciseKind } from "./workouts";

/** One logged set, as the weight review needs it. */
export interface WeightSetRow {
  exercise_key: string;
  exercise_name: string;
  kind: ExerciseKind;
  performed_on: IsoDate;
  reps: number | null;
  weight_kg: number | null;
  workout_log_id: string;
  exercise_position: number;
}

/** Total strength volume in one calendar week (Monday to Sunday). */
export interface WeekBucket {
  weekStart: IsoDate;
  /** Strength only: assisted numbers are help given, not load carried. */
  volumeKg: number;
  /** Distinct finished sessions that week, of any kind. */
  sessions: number;
}

/** The heaviest work on one exercise inside one week. */
export interface WeekBest {
  /** Heaviest carried for strength; least help for assisted machines. */
  bestKg: number;
  /** Most reps she managed at that best weight. */
  repsAtBest: number | null;
  sessions: number;
  volumeKg: number;
  latestOn: IsoDate;
}

export interface SessionBestPoint {
  date: IsoDate;
  /** Heaviest set that session; least help for assisted machines. */
  value: number;
}

export interface ExerciseWeightReview {
  key: string;
  name: string;
  kind: ExerciseKind;
  thisWeek: WeekBest | null;
  lastWeek: WeekBest | null;
  /**
   * This week minus last week, in kg. Also the sign of the previous-session
   * comparison when there is no last week (see `previous`).
   * For assisted machines a negative change is progress: less help needed.
   */
  changeKg: number | null;
  /** Where the change is measured against, when last week has no session. */
  compareTo: "lastWeek" | "previousSession" | null;
  /** Most recent session before this week, for weeks she skipped training. */
  previous: { bestKg: number; repsAtBest: number | null; date: IsoDate } | null;
  /** Most recent session in the window, and the first one. */
  latest: SessionBestPoint | null;
  first: SessionBestPoint | null;
  /** One point per session, oldest first, for the exercise's own chart. */
  points: SessionBestPoint[];
}

export interface WeightProgressSummary {
  /** Oldest to newest, always ending with the week containing `today`. */
  weeks: WeekBucket[];
  from: IsoDate;
  thisWeekStart: IsoDate;
  lastWeekStart: IsoDate;
  thisWeekVolumeKg: number;
  lastWeekVolumeKg: number;
  volumeChangeKg: number;
  exercises: ExerciseWeightReview[];
}

/** Six calendar weeks: this week and the five before it. */
export const WEIGHT_REVIEW_WEEKS = 6;

const inWeek = (date: IsoDate, weekStart: IsoDate) => date >= weekStart && date < addDays(weekStart, 7);

const bestOf = (kind: ExerciseKind, weights: number[]) =>
  kind === "assisted" ? Math.min(...weights) : Math.max(...weights);

function weekBest(rows: WeightSetRow[], kind: ExerciseKind): WeekBest | null {
  const weighted = rows.filter((row) => row.weight_kg !== null);
  if (weighted.length === 0) return null;
  const bestKg = round(
    bestOf(
      kind,
      weighted.map((row) => row.weight_kg as number),
    ),
    1,
  );
  const atBest = weighted.filter((row) => row.weight_kg === bestKg);
  const reps = atBest.map((row) => row.reps).filter((value): value is number => value !== null);
  return {
    bestKg,
    repsAtBest: reps.length > 0 ? Math.max(...reps) : null,
    sessions: new Set(weighted.map((row) => row.workout_log_id)).size,
    volumeKg:
      kind === "strength"
        ? Math.round(weighted.reduce((total, row) => total + (row.reps ?? 0) * (row.weight_kg ?? 0), 0))
        : 0,
    latestOn: weighted.reduce(
      (latest, row) => (row.performed_on > latest ? row.performed_on : latest),
      weighted[0].performed_on,
    ),
  };
}

interface SessionPoint extends SessionBestPoint {
  repsAtBest: number | null;
}

/** One best-set point per finished session of one exercise, oldest first. */
function sessionPoints(rows: WeightSetRow[], kind: ExerciseKind): SessionPoint[] {
  const bySession = new Map<string, WeightSetRow[]>();
  for (const row of rows) {
    if (row.weight_kg === null) continue;
    const key = `${row.workout_log_id}:${row.exercise_position}`;
    bySession.set(key, [...(bySession.get(key) ?? []), row]);
  }
  return [...bySession.values()]
    .map((sets) => {
      const value = round(
        bestOf(
          kind,
          sets.map((row) => row.weight_kg as number),
        ),
        1,
      );
      const reps = sets
        .filter((row) => row.weight_kg === value)
        .map((row) => row.reps)
        .filter((value): value is number => value !== null);
      return { date: sets[0].performed_on, value, repsAtBest: reps.length > 0 ? Math.max(...reps) : null };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * What she carried last week versus this week, exercise by exercise, plus the
 * week-by-week total she lifted. Weeks are calendar weeks (Monday to Sunday)
 * in her own time zone, the same weeks the Workouts screen shows. Only
 * exercises she trained this week or last week are listed: those are the ones
 * there is anything to compare, and older ones are one tap away from the
 * exercise page and her personal bests.
 */
export function summarizeWeightProgress(rows: WeightSetRow[], today: IsoDate): WeightProgressSummary {
  const thisWeekStart = startOfWeek(today);
  const lastWeekStart = addDays(thisWeekStart, -7);
  const from = addDays(thisWeekStart, -7 * (WEIGHT_REVIEW_WEEKS - 1));

  const weeks: WeekBucket[] = Array.from({ length: WEIGHT_REVIEW_WEEKS }, (_, index) => {
    const weekStart = addDays(from, index * 7);
    const inThisWeek = rows.filter((row) => inWeek(row.performed_on, weekStart));
    return {
      weekStart,
      volumeKg: Math.round(
        inThisWeek
          .filter((row) => row.kind === "strength")
          .reduce((total, row) => total + (row.reps ?? 0) * (row.weight_kg ?? 0), 0),
      ),
      sessions: new Set(inThisWeek.map((row) => row.workout_log_id)).size,
    };
  });

  const byExercise = new Map<string, WeightSetRow[]>();
  for (const row of rows) {
    if (!usesWeight(row.kind) || row.weight_kg === null) continue;
    if (row.performed_on < from || row.performed_on >= addDays(thisWeekStart, 7)) continue;
    byExercise.set(row.exercise_key, [...(byExercise.get(row.exercise_key) ?? []), row]);
  }

  const exercises: ExerciseWeightReview[] = [...byExercise.entries()].map(([key, exerciseRows]) => {
    const kind = exerciseRows[0].kind;
    const name = [...exerciseRows].sort((a, b) => b.performed_on.localeCompare(a.performed_on))[0]
      .exercise_name;
    const thisWeek = weekBest(
      exerciseRows.filter((row) => inWeek(row.performed_on, thisWeekStart)),
      kind,
    );
    const lastWeek = weekBest(
      exerciseRows.filter((row) => inWeek(row.performed_on, lastWeekStart)),
      kind,
    );
    const points = sessionPoints(exerciseRows, kind);

    const previousPoint = points.filter((point) => point.date < thisWeekStart).at(-1) ?? null;
    const previous =
      previousPoint && lastWeek === null
        ? { bestKg: previousPoint.value, repsAtBest: previousPoint.repsAtBest, date: previousPoint.date }
        : null;

    let changeKg: number | null = null;
    let compareTo: ExerciseWeightReview["compareTo"] = null;
    if (thisWeek && lastWeek) {
      changeKg = round(thisWeek.bestKg - lastWeek.bestKg, 1);
      compareTo = "lastWeek";
    } else if (thisWeek && previous) {
      changeKg = round(thisWeek.bestKg - previous.bestKg, 1);
      compareTo = "previousSession";
    }

    const plain = (point: SessionPoint | undefined): SessionBestPoint | null =>
      point ? { date: point.date, value: point.value } : null;
    return {
      key,
      name,
      kind,
      thisWeek,
      lastWeek,
      changeKg,
      compareTo,
      previous,
      latest: plain(points.at(-1)),
      first: plain(points[0]),
      points: points.map((point) => ({ date: point.date, value: point.value })),
    };
  });

  const recent = exercises.filter((exercise) => exercise.thisWeek || exercise.lastWeek);

  const score = (exercise: ExerciseWeightReview) => {
    if (exercise.changeKg === null) return 0;
    return exercise.kind === "assisted" ? -exercise.changeKg : exercise.changeKg;
  };
  const tier = (exercise: ExerciseWeightReview) => {
    if (exercise.thisWeek && exercise.lastWeek)
      return score(exercise) > 0 ? 0 : score(exercise) === 0 ? 1 : 2;
    if (exercise.thisWeek) return 3;
    return 4;
  };
  recent.sort((a, b) => tier(a) - tier(b) || score(b) - score(a) || a.name.localeCompare(b.name));

  const thisWeekVolumeKg = weeks.at(-1)?.volumeKg ?? 0;
  const lastWeekVolumeKg = weeks.at(-2)?.volumeKg ?? 0;
  return {
    weeks,
    from,
    thisWeekStart,
    lastWeekStart,
    thisWeekVolumeKg,
    lastWeekVolumeKg,
    volumeChangeKg: thisWeekVolumeKg - lastWeekVolumeKg,
    exercises: recent,
  };
}
