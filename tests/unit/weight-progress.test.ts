import { describe, expect, it } from "vitest";
import { summarizeWeightProgress, WEIGHT_REVIEW_WEEKS, type WeightSetRow } from "@/lib/weight-progress";

// 2026-12-22 is a Tuesday: this week starts Monday 2026-12-21, last week
// started Monday 2026-12-14.
const TODAY = "2026-12-22";

const set = (overrides: Partial<WeightSetRow> & Pick<WeightSetRow, "performed_on">): WeightSetRow => ({
  exercise_key: "leg-press",
  exercise_name: "Leg press",
  kind: "strength",
  reps: 12,
  weight_kg: 40,
  workout_log_id: "log-1",
  exercise_position: 0,
  ...overrides,
});

describe("weight progress, week by week", () => {
  it("compares this week's heaviest set with last week's, per exercise", () => {
    const summary = summarizeWeightProgress(
      [
        set({ performed_on: "2026-12-15", weight_kg: 40, workout_log_id: "last-week" }),
        set({ performed_on: "2026-12-22", weight_kg: 42.5, workout_log_id: "this-week" }),
      ],
      TODAY,
    );
    expect(summary.thisWeekStart).toBe("2026-12-21");
    expect(summary.lastWeekStart).toBe("2026-12-14");
    const [legPress] = summary.exercises;
    expect(legPress.thisWeek).toMatchObject({ bestKg: 42.5, repsAtBest: 12, sessions: 1 });
    expect(legPress.lastWeek).toMatchObject({ bestKg: 40 });
    expect(legPress.changeKg).toBe(2.5);
    expect(legPress.compareTo).toBe("lastWeek");
    expect(legPress.points).toEqual([
      { date: "2026-12-15", value: 40 },
      { date: "2026-12-22", value: 42.5 },
    ]);
  });

  it("keeps Sunday in the week it belongs to and Monday in the next", () => {
    const summary = summarizeWeightProgress(
      [
        set({ performed_on: "2026-12-20", weight_kg: 40, workout_log_id: "sunday" }),
        set({ performed_on: "2026-12-21", weight_kg: 45, workout_log_id: "monday" }),
      ],
      TODAY,
    );
    const [legPress] = summary.exercises;
    expect(legPress.lastWeek?.bestKg).toBe(40);
    expect(legPress.thisWeek?.bestKg).toBe(45);
  });

  it("falls back to the previous session when she skipped last week", () => {
    const summary = summarizeWeightProgress(
      [
        set({ performed_on: "2026-12-01", weight_kg: 35, workout_log_id: "earlier" }),
        set({ performed_on: "2026-12-22", weight_kg: 37.5, workout_log_id: "this-week" }),
      ],
      TODAY,
    );
    const [legPress] = summary.exercises;
    expect(legPress.lastWeek).toBeNull();
    expect(legPress.previous).toMatchObject({ bestKg: 35, date: "2026-12-01" });
    expect(legPress.changeKg).toBe(2.5);
    expect(legPress.compareTo).toBe("previousSession");
  });

  it("counts the heaviest set of the week, with the most reps she did at it", () => {
    const summary = summarizeWeightProgress(
      [
        set({ performed_on: "2026-12-22", weight_kg: 40, reps: 15 }),
        set({ performed_on: "2026-12-22", weight_kg: 42.5, reps: 8 }),
        set({ performed_on: "2026-12-22", weight_kg: 42.5, reps: 10 }),
      ],
      TODAY,
    );
    expect(summary.exercises[0].thisWeek).toMatchObject({ bestKg: 42.5, repsAtBest: 10, sessions: 1 });
    // One point per session, so the three sets collapse into the heaviest.
    expect(summary.exercises[0].points).toEqual([{ date: "2026-12-22", value: 42.5 }]);
  });

  it("treats assisted machines by least help, where down is progress", () => {
    const summary = summarizeWeightProgress(
      [
        set({
          exercise_key: "assisted-pullup",
          exercise_name: "Assisted pull-up",
          kind: "assisted",
          performed_on: "2026-12-16",
          weight_kg: 25,
          workout_log_id: "last-week",
        }),
        set({
          exercise_key: "assisted-pullup",
          exercise_name: "Assisted pull-up",
          kind: "assisted",
          performed_on: "2026-12-22",
          weight_kg: 20,
          workout_log_id: "this-week",
        }),
      ],
      TODAY,
    );
    const [pullup] = summary.exercises;
    expect(pullup.thisWeek?.bestKg).toBe(20);
    expect(pullup.changeKg).toBe(-5);
  });

  it("leaves bodyweight, timed and unweighted sets out of the weight review", () => {
    const summary = summarizeWeightProgress(
      [
        set({ kind: "bodyweight", performed_on: "2026-12-22", weight_kg: null }),
        set({ kind: "timed", performed_on: "2026-12-22", weight_kg: null }),
        set({ performed_on: "2026-12-22", weight_kg: null }),
      ],
      TODAY,
    );
    expect(summary.exercises).toEqual([]);
    expect(summary.thisWeekVolumeKg).toBe(0);
  });

  it("totals strength volume per week and counts distinct sessions", () => {
    const summary = summarizeWeightProgress(
      [
        set({ performed_on: "2026-12-15", reps: 12, weight_kg: 40, workout_log_id: "a" }),
        set({ performed_on: "2026-12-17", reps: 10, weight_kg: 40, workout_log_id: "b" }),
        set({
          exercise_key: "assisted-pullup",
          exercise_name: "Assisted pull-up",
          kind: "assisted",
          performed_on: "2026-12-17",
          reps: 8,
          weight_kg: 20,
          workout_log_id: "b",
        }),
        set({ performed_on: "2026-12-22", reps: 12, weight_kg: 42.5, workout_log_id: "c" }),
      ],
      TODAY,
    );
    expect(summary.weeks).toHaveLength(WEIGHT_REVIEW_WEEKS);
    expect(summary.lastWeekVolumeKg).toBe(12 * 40 + 10 * 40);
    expect(summary.thisWeekVolumeKg).toBe(12 * 42.5);
    expect(summary.volumeChangeKg).toBe(summary.thisWeekVolumeKg - summary.lastWeekVolumeKg);
    // The assisted set shares session b, so last week had two sessions, not three.
    expect(summary.weeks.at(-2)).toMatchObject({ weekStart: "2026-12-14", sessions: 2 });
    expect(summary.weeks.at(-1)).toMatchObject({ weekStart: "2026-12-21", sessions: 1 });
  });

  it("shows every week in the window, even empty ones, and ignores older work", () => {
    const summary = summarizeWeightProgress(
      [
        set({ performed_on: "2026-11-01", weight_kg: 30, workout_log_id: "too-old" }),
        set({ performed_on: "2026-12-22", weight_kg: 42.5, workout_log_id: "this-week" }),
      ],
      TODAY,
    );
    expect(summary.from).toBe("2026-11-16");
    expect(summary.weeks.map((week) => week.weekStart)).toEqual([
      "2026-11-16",
      "2026-11-23",
      "2026-11-30",
      "2026-12-07",
      "2026-12-14",
      "2026-12-21",
    ]);
    const [legPress] = summary.exercises;
    expect(legPress.first).toEqual({ date: "2026-12-22", value: 42.5 });
    expect(legPress.latest).toEqual({ date: "2026-12-22", value: 42.5 });
  });

  it("puts exercises she improved on first", () => {
    const summary = summarizeWeightProgress(
      [
        set({
          exercise_key: "hip-thrust",
          exercise_name: "Hip thrust",
          performed_on: "2026-12-16",
          weight_kg: 60,
          workout_log_id: "a",
        }),
        set({
          exercise_key: "hip-thrust",
          exercise_name: "Hip thrust",
          performed_on: "2026-12-22",
          weight_kg: 55,
          workout_log_id: "b",
        }),
        set({ performed_on: "2026-12-16", weight_kg: 40, workout_log_id: "a" }),
        set({ performed_on: "2026-12-22", weight_kg: 45, workout_log_id: "b" }),
      ],
      TODAY,
    );
    expect(summary.exercises.map((exercise) => exercise.key)).toEqual(["leg-press", "hip-thrust"]);
  });

  it("lists only exercises trained this week or last week", () => {
    const summary = summarizeWeightProgress(
      [
        set({
          exercise_key: "cable-kickbacks",
          exercise_name: "Cable kickbacks",
          performed_on: "2026-12-09",
          weight_kg: 20,
          workout_log_id: "two-weeks-ago",
        }),
        set({ performed_on: "2026-12-22", weight_kg: 42.5, workout_log_id: "this-week" }),
      ],
      TODAY,
    );
    expect(summary.exercises.map((exercise) => exercise.key)).toEqual(["leg-press"]);
  });

  it("is empty with no logged sets", () => {
    const summary = summarizeWeightProgress([], TODAY);
    expect(summary.exercises).toEqual([]);
    expect(summary.weeks.every((week) => week.volumeKg === 0 && week.sessions === 0)).toBe(true);
  });
});
