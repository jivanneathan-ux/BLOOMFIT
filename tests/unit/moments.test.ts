import { describe, expect, it } from "vitest";
import { celebrationMoments, type MomentSource } from "@/lib/moments";
import { badgeInfo } from "@/lib/rewards";

const base: MomentSource = { today: "2026-12-25" };

describe("celebration moments", () => {
  it("celebrates a badge earned this week, with its real title", () => {
    const moments = celebrationMoments({
      ...base,
      badges: [{ badge_key: "first-workout", period_start: "2026-12-21", earned_at: "2026-12-23T10:00:00Z" }],
    });
    expect(moments).toHaveLength(1);
    expect(moments[0].title).toContain(badgeInfo("first-workout").title);
    expect(moments[0].draft).toContain(badgeInfo("first-workout").title);
    expect(moments[0].id).toBe("badge:first-workout:2026-12-21");
  });

  it("ignores badges from before this week and picks the freshest", () => {
    const moments = celebrationMoments({
      ...base,
      badges: [
        { badge_key: "old-one", period_start: "2026-11-01", earned_at: "2026-11-02T10:00:00Z" },
        { badge_key: "newer", period_start: "2026-12-21", earned_at: "2026-12-22T10:00:00Z" },
        { badge_key: "freshest", period_start: "2026-12-21", earned_at: "2026-12-24T10:00:00Z" },
      ],
    });
    expect(moments.map((moment) => moment.id)).toEqual(["badge:freshest:2026-12-21"]);
  });

  it("celebrates a finished workout week and a perfect water week", () => {
    const moments = celebrationMoments({
      ...base,
      workouts: { completed: 3, planned: 3, rhythm_weeks: 2 },
      water: { goal_days: 4, days: 4 },
    });
    expect(moments.map((moment) => moment.id)).toEqual(["workouts:2026-12-21", "water:2026-12-21"]);
  });

  it("stays quiet for partial weeks and short water logs", () => {
    expect(
      celebrationMoments({
        ...base,
        workouts: { completed: 2, planned: 3, rhythm_weeks: 5 },
        water: { goal_days: 2, days: 2 },
      }),
    ).toEqual([]);
  });

  it("marks steady-week milestones every four weeks only", () => {
    const at = (rhythm: number) =>
      celebrationMoments({
        ...base,
        workouts: { completed: 1, planned: 3, rhythm_weeks: rhythm },
      }).map((moment) => moment.id);
    expect(at(4)).toEqual(["rhythm:2026-12-21"]);
    expect(at(5)).toEqual([]);
    expect(at(8)).toEqual(["rhythm:2026-12-21"]);
  });

  it("never shows more than two", () => {
    const moments = celebrationMoments({
      ...base,
      badges: [{ badge_key: "fresh", period_start: "2026-12-21", earned_at: "2026-12-25T09:00:00Z" }],
      workouts: { completed: 3, planned: 3, rhythm_weeks: 4 },
      water: { goal_days: 5, days: 5 },
    });
    expect(moments).toHaveLength(2);
  });

  it("is empty when nothing is shared", () => {
    expect(celebrationMoments({ ...base, workouts: null })).toEqual([]);
  });
});
