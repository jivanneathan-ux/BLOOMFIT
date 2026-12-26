import { round } from "./utils";
import type { Enums } from "./supabase/database.types";

export type ExerciseKind = Enums<"exercise_kind">;
export type Readiness = Enums<"readiness">;
export type DayIntensity = Enums<"day_intensity">;

/** What the programme asks for. Also the shape stored inside a session. */
export interface PlannedExercise {
  key: string;
  name: string;
  kind: ExerciseKind;
  muscles: string[];
  sets: number;
  reps_min: number | null;
  reps_max: number | null;
  per_side: boolean;
  duration_seconds: number | null;
  rest_seconds: number;
  target_weight_kg: number | null;
  note: string | null;
}

export interface SetResult {
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  duration_seconds: number | null;
  reps_in_reserve?: number | null;
}

export const usesWeight = (kind: ExerciseKind) => kind === "strength" || kind === "assisted";
export const usesReps = (kind: ExerciseKind) => kind !== "timed" && kind !== "cardio";
export const usesDuration = (kind: ExerciseKind) => kind === "timed" || kind === "cardio";

export function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds} sec`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${minutes} min` : `${minutes} min ${rest} sec`;
}

/** 75 becomes "1:15" and 3661 becomes "1:01:01". */
export function formatClock(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const tail = String(seconds % 60).padStart(2, "0");
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, "0")}:${tail}` : `${minutes}:${tail}`;
}

type Prescription = Pick<
  PlannedExercise,
  "kind" | "sets" | "reps_min" | "reps_max" | "per_side" | "duration_seconds"
>;

export function formatReps({ reps_min, reps_max }: Pick<PlannedExercise, "reps_min" | "reps_max">) {
  const low = reps_min ?? reps_max;
  const high = reps_max ?? reps_min;
  if (low === null || high === null) return "";
  return low === high ? String(low) : `${low}–${high}`;
}

/** A short value such as "40 kg × 12" stays on one line. */
const together = (text: string) => text.replaceAll(" ", "\u00a0");

/** "4 × 10–12", "3 × 30 sec each side" or "15 min". */
export function describePrescription(exercise: Prescription) {
  const side = exercise.per_side ? " each side" : "";
  if (usesDuration(exercise.kind)) {
    const time = formatDuration(exercise.duration_seconds ?? 30);
    return together(exercise.sets > 1 ? `${exercise.sets} × ${time}` : time) + side;
  }
  const reps = formatReps(exercise);
  return together(reps ? `${exercise.sets} × ${reps}` : `${exercise.sets} sets`) + side;
}

/** Time under tension plus rest, plus a minute or so to set up each machine. */
export function estimateMinutes(exercises: (Prescription & { rest_seconds: number })[]) {
  if (exercises.length === 0) return 0;
  const seconds = exercises.reduce((total, exercise) => {
    const sides = exercise.per_side ? 2 : 1;
    const work = usesDuration(exercise.kind)
      ? (exercise.duration_seconds ?? 30) * sides
      : (exercise.reps_max ?? exercise.reps_min ?? 10) * 3.5 * sides;
    const setup = exercise.kind === "cardio" ? 60 : 75;
    return total + exercise.sets * work + (exercise.sets - 1) * exercise.rest_seconds + setup;
  }, 0);
  return Math.max(5, Math.round(seconds / 60 / 5) * 5);
}

/** Tired and sore days get less volume and more rest. Showing up still counts in full. */
export function adaptForReadiness(exercises: PlannedExercise[], readiness: Readiness): PlannedExercise[] {
  if (readiness === "good") return exercises;
  return exercises.map((exercise) => {
    const cardio = exercise.kind === "cardio";
    return {
      ...exercise,
      sets: cardio ? exercise.sets : Math.max(exercise.sets > 1 ? 2 : 1, exercise.sets - 1),
      duration_seconds:
        cardio && exercise.duration_seconds
          ? Math.round((exercise.duration_seconds * 0.75) / 60) * 60
          : exercise.duration_seconds,
      rest_seconds: exercise.rest_seconds > 0 ? exercise.rest_seconds + 15 : 0,
      target_weight_kg:
        exercise.target_weight_kg !== null && exercise.kind === "strength" && readiness === "sore"
          ? Math.max(0, roundToPlate(exercise.target_weight_kg * 0.85))
          : exercise.target_weight_kg,
    };
  });
}

export const roundToPlate = (kg: number) => round(Math.round(kg * 2) / 2, 1);

/** Small muscles move up in small steps. */
const SMALL_MUSCLES = new Set(["Side shoulders", "Side glutes", "Triceps", "Biceps", "Shoulders"]);

export type Suggestion = {
  tone: "up" | "almost" | "steady" | "ease" | "start";
  text: string;
  weight_kg: number | null;
};

/**
 * Double progression: first fill the rep range, then add a little weight. Adding
 * load takes two clean top-end sessions in a row; adding reps or taking less
 * help only takes one. Asks for one to three reps in reserve and never pushes
 * on a tired or sore day.
 */
export function suggestProgression(
  exercise: PlannedExercise,
  last: SetResult[],
  readiness: Readiness = "good",
  streak: number = 0,
): Suggestion {
  if (exercise.kind === "cardio") {
    return { tone: "steady", weight_kg: null, text: "A pace where you can still chat is perfect." };
  }
  if (last.length === 0) {
    return {
      tone: "start",
      weight_kg: exercise.target_weight_kg,
      text: usesWeight(exercise.kind)
        ? "Start with a weight that leaves you two or three good reps to spare."
        : "Go slowly the first time and stop while your form still feels tidy.",
    };
  }

  const weights = last.map((set) => set.weight_kg).filter((kg): kg is number => kg !== null);
  const usual =
    weights.length > 0 ? (exercise.kind === "assisted" ? Math.min(...weights) : Math.max(...weights)) : null;

  if (readiness !== "good") {
    return {
      tone: "ease",
      weight_kg: usual === null || exercise.kind === "assisted" ? usual : roundToPlate(usual * 0.9),
      text: "Take it lighter today. Easy sessions keep you growing too.",
    };
  }

  const completedAll = last.length >= exercise.sets;
  const grinding = last.some((set) => set.reps_in_reserve === 0);

  if (exercise.kind === "timed") {
    const goal = exercise.duration_seconds ?? 30;
    const reached = completedAll && last.every((set) => (set.duration_seconds ?? 0) >= goal);
    return reached && !grinding
      ? {
          tone: "up",
          weight_kg: null,
          text: `You held every set last time. Try ${goal + 5} seconds if it feels good.`,
        }
      : { tone: "steady", weight_kg: null, text: "Match last time with calm, steady breathing." };
  }

  const top = exercise.reps_max ?? exercise.reps_min ?? 12;
  const filled = completedAll && last.every((set) => (set.reps ?? 0) >= top);

  if (!filled || grinding) {
    return {
      tone: "steady",
      weight_kg: usual,
      text: grinding
        ? "Last time was hard work. Stay here until it feels smoother."
        : `Stay at this level and build towards ${top} reps on every set.`,
    };
  }
  if (exercise.kind === "bodyweight" || usual === null) {
    return {
      tone: "up",
      weight_kg: null,
      text: "Every rep done last time. Add one or two, or slow each one down.",
    };
  }
  if (exercise.kind === "assisted") {
    const next = Math.max(0, roundToPlate(usual - 2.5));
    return {
      tone: "up",
      weight_kg: next,
      text: `Beautiful work last time. Try ${next} kg of help if you feel ready.`,
    };
  }
  // Heavier weights wait for a second clean session at the top of the range.
  if (streak < 2) {
    return {
      tone: "almost",
      weight_kg: usual,
      text: `Nearly there. One more session like this at ${usual} kg and we will try a little heavier.`,
    };
  }
  const step = usual < 10 || exercise.muscles.some((muscle) => SMALL_MUSCLES.has(muscle)) ? 1 : 2.5;
  const next = roundToPlate(usual + step);
  return {
    tone: "up",
    weight_kg: next,
    text: `Two strong sessions in a row. Try ${next} kg, keeping one to three reps spare.`,
  };
}

/** Short reminders written against an exercise, keyed by its position in a session. */
export type ExerciseNotes = Record<string, string>;

/** Notes as they are stored: trimmed, keyed by position, with blanks dropped. */
export function normalizeExerciseNotes(raw: unknown): ExerciseNotes {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const notes: ExerciseNotes = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!/^\d+$/.test(key) || Number(key) > 60 || typeof value !== "string") continue;
    const trimmed = value.trim();
    if (trimmed) notes[key] = trimmed;
  }
  return notes;
}

/** The reminder left against one exercise position, if there is one. */
export function exerciseNoteFor(
  notes: ExerciseNotes | Record<string, string> | null | undefined,
  position: number,
): string | null {
  const note = notes?.[String(position)]?.trim();
  return note ? note : null;
}

/** A session finished every prescribed set at the top of the rep range, without grinding. */
export function isTopEndSession(exercise: PlannedExercise, sets: SetResult[]): boolean {
  const top = exercise.reps_max ?? exercise.reps_min;
  if (top === null || sets.length < exercise.sets) return false;
  return sets.every((set) => (set.reps ?? 0) >= top) && !sets.some((set) => set.reps_in_reserve === 0);
}

/**
 * Consecutive top-end sessions, newest first. The run ends at the first session
 * that missed a set, fell short of the top reps, or was ground out.
 */
export function topEndStreak(sessions: { sets: SetResult[] }[], exercise: PlannedExercise): number {
  let streak = 0;
  for (const session of sessions) {
    if (!isTopEndSession(exercise, session.sets)) break;
    streak += 1;
  }
  return streak;
}

/** Total weight moved. Assisted work is left out because its number means help, not load. */
export const totalVolume = (sets: { kind: ExerciseKind; reps: number | null; weight_kg: number | null }[]) =>
  Math.round(
    sets
      .filter((set) => set.kind === "strength")
      .reduce((total, set) => total + (set.reps ?? 0) * (set.weight_kg ?? 0), 0),
  );

export function describeSet(kind: ExerciseKind, set: Omit<SetResult, "set_number">) {
  if (usesDuration(kind)) return together(formatDuration(set.duration_seconds ?? 0));
  if (set.weight_kg === null || kind === "bodyweight") return together(`${set.reps ?? 0} reps`);
  return together(`${set.weight_kg} kg ${kind === "assisted" ? "help " : ""}× ${set.reps ?? 0}`);
}

export const INTENSITY_LABELS: Record<DayIntensity, string> = {
  focus: "Strength day",
  light: "Light day",
  rest: "Rest day",
};

interface Best {
  kind: ExerciseKind;
  best_weight_kg: number | null;
  best_weight_reps: number | null;
  best_reps: number | null;
  best_duration_seconds: number | null;
}

/** The one number that matters for a kind of exercise, with a little context. */
export function describeBest(best: Best): { value: string; detail: string } {
  if (usesDuration(best.kind)) return { value: formatDuration(best.best_duration_seconds ?? 0), detail: "" };
  if (best.kind === "assisted" && best.best_weight_kg !== null)
    return { value: `${best.best_weight_kg} kg`, detail: "help" };
  if (best.kind === "strength" && best.best_weight_kg !== null) {
    return { value: `${best.best_weight_kg} kg`, detail: `× ${best.best_weight_reps ?? 0}` };
  }
  return { value: String(best.best_reps ?? 0), detail: "reps" };
}

/** One point per session for the progress chart: heaviest weight, least help, most reps or longest hold. */
export function sessionBest(kind: ExerciseKind, sets: Omit<SetResult, "set_number">[]): number | null {
  const pick = (values: (number | null)[], best: (...numbers: number[]) => number) => {
    const known = values.filter((value): value is number => value !== null);
    return known.length > 0 ? best(...known) : null;
  };
  if (usesDuration(kind))
    return pick(
      sets.map((set) => set.duration_seconds),
      Math.max,
    );
  const weight = pick(
    sets.map((set) => set.weight_kg),
    kind === "assisted" ? Math.min : Math.max,
  );
  return usesWeight(kind) && weight !== null
    ? weight
    : pick(
        sets.map((set) => set.reps),
        Math.max,
      );
}

export const KIND_LABELS: Record<ExerciseKind, string> = {
  strength: "Weights",
  bodyweight: "Bodyweight",
  assisted: "Assisted machine",
  timed: "Timed hold",
  cardio: "Cardio or stretching",
};
