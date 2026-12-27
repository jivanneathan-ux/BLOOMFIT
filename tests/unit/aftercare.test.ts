import { describe, expect, it } from "vitest";
import {
  CARE_STEPS,
  CARE_STEP_INFO,
  careDueAt,
  careWhenLabel,
  isCareStep,
  withinLastHours,
} from "@/lib/aftercare";
import { weekdayOf } from "@/lib/dates";
import { dueReminder } from "@/lib/reminders";

describe("aftercare sequence", () => {
  it("runs shower, then food, then water, then rest — in that order", () => {
    expect(CARE_STEPS).toEqual(["shower", "eat", "water", "rest"]);
    const minutes = CARE_STEPS.map((step) => CARE_STEP_INFO[step].minutes);
    expect([...minutes].sort((a, b) => a - b)).toEqual(minutes);
  });

  it("asks her to shower first and eat soon after, like a boyfriend would", () => {
    expect(CARE_STEP_INFO.shower.push?.title).toMatch(/shower/i);
    expect(CARE_STEP_INFO.eat.push?.title).toMatch(/eat/i);
    expect(CARE_STEP_INFO.eat.minutes).toBeGreaterThan(CARE_STEP_INFO.shower.minutes);
    expect(CARE_STEP_INFO.eat.minutes).toBeLessThanOrEqual(60);
  });

  it("keeps water on the card only, so her phone buzzes at most three times", () => {
    expect(CARE_STEPS.filter((step) => CARE_STEP_INFO[step].push !== null)).toEqual([
      "shower",
      "eat",
      "rest",
    ]);
  });

  it("schedules each step the given minutes after she finishes", () => {
    const finished = new Date("2026-12-22T18:00:00.000Z");
    expect(careDueAt(finished, "shower").toISOString()).toBe("2026-12-22T18:05:00.000Z");
    expect(careDueAt(finished, "eat").toISOString()).toBe("2026-12-22T18:30:00.000Z");
    expect(careWhenLabel("shower")).toContain("5 min");
    expect(careWhenLabel("rest")).toContain("hour");
  });

  it("only accepts the four steps", () => {
    expect(isCareStep("eat")).toBe(true);
    expect(isCareStep("massage")).toBe(false);
  });

  it("knows whether she finished recently", () => {
    expect(withinLastHours(new Date(Date.now() - 30 * 60_000).toISOString(), 3)).toBe(true);
    expect(withinLastHours(new Date(Date.now() - 5 * 60 * 60_000).toISOString(), 3)).toBe(false);
    expect(withinLastHours(null, 3)).toBe(false);
  });

  it("never shows the after-workout reminder as a timed home nudge", () => {
    const today = "2026-12-22";
    const result = dueReminder(
      [
        {
          kind: "post_workout",
          is_enabled: true,
          times: ["09:00"],
          days: [weekdayOf(today)],
        },
      ],
      { today, minutes: 9 * 60 + 30, done: {} },
    );
    expect(result).toBeNull();
  });
});
