import { describe, expect, it } from "vitest";
import { addDays } from "@/lib/dates";
import { gentleStreak, habitPercent } from "@/lib/habits";
import {
  comparePeriod,
  journeyPercent,
  latestChange,
  seriesFor,
  smoothTrend,
  weightNote,
  type Measurement,
} from "@/lib/progress";
import { stageProgress } from "@/lib/rewards";

const today = "2026-12-22";
const weigh = (daysAgo: number, weight_kg: number, extra: Partial<Measurement> = {}): Measurement => ({
  id: String(daysAgo),
  measured_on: addDays(today, -daysAgo),
  weight_kg,
  waist_cm: null,
  hips_cm: null,
  thigh_cm: null,
  context: [],
  note: null,
  ...extra,
});

describe("weight trend", () => {
  it("smooths out a single spike", () => {
    const points = seriesFor([weigh(3, 60), weigh(2, 60), weigh(1, 60), weigh(0, 62)], "weight_kg");
    const trend = smoothTrend(points).at(-1)!.trend;
    expect(trend).toBeGreaterThan(60);
    expect(trend).toBeLessThan(60.5);
  });
  it("reports the latest change", () => {
    expect(latestChange(seriesFor([weigh(7, 60), weigh(0, 59.6)], "weight_kg"))?.change).toBe(-0.4);
  });
});

describe("how weight is talked about", () => {
  it("never calls a rise fat gain", () => {
    const notes = [[], ["cycle"], ["salty_meal"], ["sore"], ["stress"]].map((context) =>
      weightNote([weigh(1, 60), weigh(0, 61, { context })], today),
    );
    for (const note of notes) {
      expect(note).toMatch(/water|hormones/);
      expect(note).not.toMatch(/gained fat|fat gain(?!\.)|bad|fail/i);
    }
    expect(notes[1]).toMatch(/cycle/);
  });
  it("slows things down when weight drops fast", () => {
    const fast = [weigh(28, 60), weigh(21, 58), weigh(14, 56), weigh(7, 54), weigh(0, 52)];
    expect(weightNote(fast, today)).toMatch(/eating enough/);
  });
  it("is kind to an empty page", () => {
    expect(weightNote([], today)).toMatch(/Whenever you feel ready/);
  });
});

describe("journey", () => {
  it("stays between 0 and 100", () => {
    expect(journeyPercent(60, 55, 57.5)).toBe(50);
    expect(journeyPercent(60, 55, 61)).toBe(0);
    expect(journeyPercent(60, 55, 54)).toBe(100);
    expect(journeyPercent(60, null, 54)).toBeNull();
  });
  it("compares the last reading before a period with the last one inside it", () => {
    const rows = [weigh(40, 60), weigh(20, 59), weigh(2, 58.5)];
    const [weight] = comparePeriod(rows, addDays(today, -30), today);
    expect(weight).toEqual({ metric: "weight_kg", from: 60, to: 58.5, change: -1.5 });
  });
});

describe("gentle streaks", () => {
  const days = (...ago: number[]) => ago.map((n) => addDays(today, -n));
  it("does not end because today is still open", () => {
    expect(gentleStreak(days(1, 2, 3), today)).toBe(3);
  });
  it("forgives one missed day, but not two", () => {
    expect(gentleStreak(days(0, 1, 3, 4), today)).toBe(4);
    expect(gentleStreak(days(0, 1, 4, 5), today)).toBe(2);
    expect(gentleStreak(days(0, 2, 4), today)).toBe(2);
  });
  it("is zero when there is nothing recent", () => {
    expect(gentleStreak(days(9, 10), today)).toBe(0);
    expect(gentleStreak([], today)).toBe(0);
  });
  it("turns ticks into a percentage", () => {
    expect(habitPercent(28, 8, 7)).toBe(50);
    expect(habitPercent(3, 0, 7)).toBe(0);
  });
});

describe("growth", () => {
  it("measures progress inside the current stage", () => {
    expect(stageProgress({ points: 150, stage: "plant", stage_from: 90, next_at: 210 })).toBe(50);
    expect(stageProgress({ points: 500, stage: "bloom", stage_from: 360, next_at: null })).toBe(100);
  });
});
