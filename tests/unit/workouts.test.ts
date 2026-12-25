import { describe, expect, it } from "vitest";
import { EXERCISE_LIST, exerciseKeyFromName, swapCandidates } from "@/lib/exercise-library";
import {
  adaptForReadiness,
  describePrescription,
  describeSet,
  estimateMinutes,
  formatClock,
  suggestProgression,
  totalVolume,
  type PlannedExercise,
  type SetResult,
} from "@/lib/workouts";

const legPress: PlannedExercise = {
  key: "leg-press",
  name: "Leg press",
  kind: "strength",
  muscles: ["Quads", "Glutes"],
  sets: 3,
  reps_min: 12,
  reps_max: 12,
  per_side: false,
  duration_seconds: null,
  rest_seconds: 90,
  target_weight_kg: 40,
  note: null,
};
const done = (reps: number, weight_kg: number | null, extra: Partial<SetResult> = {}): SetResult[] =>
  [1, 2, 3].map((set_number) => ({ set_number, reps, weight_kg, duration_seconds: null, ...extra }));

describe("describing a prescription", () => {
  // Numbers and their units are joined by spaces that never break, written here as "_".
  const seen = (text: string) => text.replaceAll("\u00a0", "_");
  it("reads naturally for every kind", () => {
    const describe = (changes: object) => seen(describePrescription({ ...legPress, ...changes }));
    expect(describe({ sets: 4, reps_min: 10 })).toBe("4_×_10–12");
    expect(describe({ per_side: true })).toBe("3_×_12 each side");
    expect(describe({ kind: "timed", duration_seconds: 30 })).toBe("3_×_30_sec");
    expect(describe({ kind: "cardio", sets: 1, duration_seconds: 900 })).toBe("15_min");
  });
  it("formats sets and clocks", () => {
    const set = { reps: 12, weight_kg: 40, duration_seconds: null };
    expect(seen(describeSet("strength", set))).toBe("40_kg_×_12");
    expect(seen(describeSet("assisted", { ...set, weight_kg: 25 }))).toBe("25_kg_help_×_12");
    expect(seen(describeSet("bodyweight", set))).toBe("12_reps");
    expect(seen(describeSet("timed", { ...set, duration_seconds: 45 }))).toBe("45_sec");
    expect([formatClock(75), formatClock(3661), formatClock(-4)]).toEqual(["1:15", "1:01:01", "0:00"]);
  });
});

describe("session length", () => {
  it("is realistic for a five-exercise strength day", () => {
    const minutes = estimateMinutes(Array.from({ length: 5 }, () => legPress));
    expect(minutes).toBeGreaterThanOrEqual(25);
    expect(minutes).toBeLessThanOrEqual(45);
  });
});

describe("listening to the body", () => {
  it("leaves a good day untouched", () => {
    expect(adaptForReadiness([legPress], "good")).toEqual([legPress]);
  });
  it("trims sets and adds rest when tired, and lightens the load when sore", () => {
    expect(adaptForReadiness([legPress], "tired")[0]).toMatchObject({
      sets: 2,
      rest_seconds: 105,
      target_weight_kg: 40,
    });
    expect(adaptForReadiness([legPress], "sore")[0]).toMatchObject({ sets: 2, target_weight_kg: 34 });
  });
  it("shortens cardio and never drops below one set", () => {
    const walk: PlannedExercise = {
      ...legPress,
      kind: "cardio",
      sets: 1,
      duration_seconds: 1200,
      rest_seconds: 0,
    };
    expect(adaptForReadiness([walk], "tired")[0]).toMatchObject({
      sets: 1,
      duration_seconds: 900,
      rest_seconds: 0,
    });
    expect(adaptForReadiness([{ ...legPress, sets: 1 }], "tired")[0].sets).toBe(1);
  });
});

describe("progressive overload", () => {
  it("only moves up when every set was filled with something to spare", () => {
    expect(suggestProgression(legPress, done(12, 40))).toMatchObject({ tone: "up", weight_kg: 42.5 });
    expect(suggestProgression(legPress, done(11, 40))).toMatchObject({ tone: "steady", weight_kg: 40 });
    expect(suggestProgression(legPress, done(12, 40, { reps_in_reserve: 0 }))).toMatchObject({
      tone: "steady",
    });
    expect(suggestProgression(legPress, done(12, 40).slice(0, 2))).toMatchObject({ tone: "steady" });
  });
  it("uses small steps for small muscles", () => {
    expect(suggestProgression({ ...legPress, muscles: ["Side shoulders"] }, done(12, 12))).toMatchObject({
      weight_kg: 13,
    });
  });
  it("means less help for assisted movements", () => {
    expect(suggestProgression({ ...legPress, kind: "assisted" }, done(12, 25))).toMatchObject({
      tone: "up",
      weight_kg: 22.5,
    });
  });
  it("never pushes on a tired or sore day", () => {
    for (const readiness of ["tired", "sore"] as const) {
      expect(suggestProgression(legPress, done(12, 40), readiness)).toMatchObject({
        tone: "ease",
        weight_kg: 36,
      });
    }
  });
  it("starts gently with no history", () => {
    expect(suggestProgression(legPress, [])).toMatchObject({ tone: "start" });
  });
});

describe("volume", () => {
  it("counts lifted weight only", () => {
    expect(
      totalVolume([
        { kind: "strength", reps: 10, weight_kg: 40 },
        { kind: "assisted", reps: 10, weight_kg: 30 },
        { kind: "bodyweight", reps: 12, weight_kg: null },
      ]),
    ).toBe(400);
  });
});

describe("exercise library", () => {
  it("covers all 25 movements in the programme with full guidance", () => {
    expect(EXERCISE_LIST).toHaveLength(25);
    for (const guide of EXERCISE_LIST) {
      expect(guide.steps.length, guide.key).toBeGreaterThanOrEqual(4);
      expect(guide.muscles.length, guide.key).toBeGreaterThan(0);
      expect(guide.cue && guide.easier, guide.key).toBeTruthy();
    }
  });
  it("suggests same-kind swaps that share muscles, never the exercise itself", () => {
    const candidates = swapCandidates(legPress);
    expect(candidates.length).toBeGreaterThan(0);
    for (const candidate of candidates) {
      expect(candidate.key).not.toBe(legPress.key);
      expect(candidate.kind).toBe(legPress.kind);
      expect(candidate.muscles.some((muscle) => legPress.muscles.includes(muscle))).toBe(true);
    }
    expect(swapCandidates({ ...legPress, muscles: [] })).toEqual([]);
  });
  it("creates stable keys for her own exercises", () => {
    expect(exerciseKeyFromName("Leg Press")).toBe("leg-press");
    expect(exerciseKeyFromName("Café step-ups!")).toBe("cafe-step-ups");
    expect(exerciseKeyFromName("🌸")).toBe("my-exercise");
  });
});
