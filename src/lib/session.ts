import type { SetInput } from "./validation/schemas";
import {
  roundToPlate,
  usesDuration,
  usesReps,
  usesWeight,
  type PlannedExercise,
  type SetResult,
  type Suggestion,
} from "./workouts";

/** One row of the player. Numbers stay text while she types. */
export interface SetDraft {
  weight: string;
  reps: string;
  seconds: string;
  rir: number | null;
  done: boolean;
  /** False while a finished set is only on this phone. */
  saved: boolean;
}

export const MAX_SETS = 20;

const text = (value: number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);
/** Reads a number the way she types it, with a point or a comma. */
export const typed = (value: string) => Number(value.trim().replace(",", "."));

/** What a set starts with, so that a normal session needs one tap per set. */
export function startingSet(
  exercise: PlannedExercise,
  suggestion: Suggestion,
  last: SetResult | undefined,
): SetDraft {
  const heavier = suggestion.tone === "up" && suggestion.weight_kg !== null;
  // More weight means starting again at the lower end of the range.
  const reps = heavier ? exercise.reps_min : (last?.reps ?? exercise.reps_min);
  const weight = suggestion.weight_kg ?? last?.weight_kg ?? exercise.target_weight_kg;
  return {
    weight: usesWeight(exercise.kind) ? text(weight === null ? null : roundToPlate(weight)) : "",
    reps: usesReps(exercise.kind) ? text(reps ?? exercise.reps_max ?? 10) : "",
    seconds: usesDuration(exercise.kind) ? text(exercise.duration_seconds ?? 30) : "",
    rir: null,
    done: false,
    saved: false,
  };
}

export function buildSets(
  exercise: PlannedExercise,
  suggestion: Suggestion,
  last: SetResult[],
  logged: SetResult[],
): SetDraft[] {
  const count = Math.min(MAX_SETS, Math.max(exercise.sets, ...logged.map((set) => set.set_number)));
  return Array.from({ length: count }, (_, index) => {
    const done = logged.find((set) => set.set_number === index + 1);
    if (!done) return startingSet(exercise, suggestion, last[index] ?? last.at(-1));
    return {
      weight: text(done.weight_kg),
      reps: text(done.reps),
      seconds: text(done.duration_seconds),
      rir: done.reps_in_reserve ?? null,
      done: true,
      saved: true,
    };
  });
}

/**
 * Brings back what this phone remembers. The database wins, except for sets that never
 * reached it and for numbers she had typed but not ticked yet.
 */
export function restoreSets(fromServer: SetDraft[], fromPhone: SetDraft[] | undefined): SetDraft[] {
  if (!fromPhone) return fromServer;
  const lastDone = fromServer.findLastIndex((set) => set.done) + 1;
  const count = Math.max(lastDone, Math.min(MAX_SETS, fromPhone.length));
  return Array.from({ length: count }, (_, index) => {
    const server = fromServer[index];
    const phone = fromPhone[index];
    if (!phone) return server;
    if (phone.done && !phone.saved) return phone;
    if (server?.done) return server;
    return { ...phone, done: false, saved: false };
  });
}

/** Something she still has to fill in before a set can be ticked. */
export function missingFrom(exercise: PlannedExercise, set: SetDraft): "reps" | "weight" | "seconds" | null {
  if (usesReps(exercise.kind) && !(typed(set.reps) > 0 && typed(set.reps) <= 500)) return "reps";
  if (usesDuration(exercise.kind) && !(typed(set.seconds) > 0 && typed(set.seconds) <= 14400))
    return "seconds";
  if (
    usesWeight(exercise.kind) &&
    set.weight.trim() !== "" &&
    !(typed(set.weight) >= 0 && typed(set.weight) <= 1000)
  )
    return "weight";
  return null;
}

export const toSetInput = (
  exercise: PlannedExercise,
  position: number,
  index: number,
  set: SetDraft,
): SetInput => ({
  exercise_position: position,
  set_number: index + 1,
  reps: usesReps(exercise.kind) ? Math.round(typed(set.reps)) : null,
  weight_kg: usesWeight(exercise.kind) && set.weight.trim() !== "" ? typed(set.weight) : null,
  duration_seconds: usesDuration(exercise.kind) ? Math.round(typed(set.seconds)) : null,
  reps_in_reserve: set.rir,
});

export const doneInputs = (exercises: PlannedExercise[], drafts: SetDraft[][]): SetInput[] =>
  drafts.flatMap((sets, position) =>
    sets.flatMap((set, index) => (set.done ? [toSetInput(exercises[position], position, index, set)] : [])),
  );

export const countSets = (drafts: SetDraft[][]) => ({
  done: drafts.flat().filter((set) => set.done).length,
  total: drafts.flat().length,
  unsaved: drafts.flat().filter((set) => set.done && !set.saved).length,
});

export const isExerciseDone = (sets: SetDraft[]) => sets.length > 0 && sets.every((set) => set.done);

/** Fills the sets that follow with the weight she just used, but never replaces one she typed. */
export const carryWeight = (sets: SetDraft[], index: number): SetDraft[] =>
  sets.map((set, row) =>
    row > index && !set.done && set.weight.trim() === "" ? { ...set, weight: sets[index].weight } : set,
  );

/** The next exercise with something left, looking forward first and then from the start. */
export function nextOpenExercise(drafts: SetDraft[][], from: number): number | null {
  const order = [...drafts.keys()].slice(from + 1).concat([...drafts.keys()].slice(0, from + 1));
  return order.find((position) => !isExerciseDone(drafts[position])) ?? null;
}

/* ---- Timed sets ---------------------------------------------------------- */

export interface HoldStep {
  label: string;
  seconds: number;
  /** Getting ready and switching sides do not count as work. */
  work: boolean;
}

export function holdSteps(exercise: Pick<PlannedExercise, "kind" | "per_side">, seconds: number): HoldStep[] {
  if (exercise.kind === "cardio") return [{ label: "Keep moving", seconds, work: true }];
  const ready = { label: "Get ready", seconds: 5, work: false };
  if (!exercise.per_side) return [ready, { label: "Hold", seconds, work: true }];
  return [
    ready,
    { label: "First side", seconds, work: true },
    { label: "Switch sides", seconds: 5, work: false },
    { label: "Second side", seconds, work: true },
  ];
}

/** Where a running hold is after some milliseconds, or null once it is over. */
export function holdAt(steps: HoldStep[], elapsedMs: number) {
  let start = 0;
  for (const [index, step] of steps.entries()) {
    const end = start + step.seconds * 1000;
    if (elapsedMs < end)
      return { index, step, remaining: Math.ceil((end - Math.max(elapsedMs, start)) / 1000) };
    start = end;
  }
  return null;
}

export const holdLength = (steps: HoldStep[]) => steps.reduce((total, step) => total + step.seconds, 0);

/** A session left open overnight should not claim ten hours of training. */
export function sessionMinutes(startedAt: string, now: number, estimate: number) {
  const minutes = Math.round((now - Date.parse(startedAt)) / 60000);
  if (!Number.isFinite(minutes) || minutes < 1) return 1;
  return minutes > 180 ? Math.max(5, estimate) : minutes;
}
