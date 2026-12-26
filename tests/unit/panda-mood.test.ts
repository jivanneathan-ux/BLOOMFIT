import { describe, expect, it } from "vitest";
import { accessoryForBadges, buddyMoodFor, isSleepyHour, waterPandaMood } from "@/lib/panda-mood";

describe("isSleepyHour", () => {
  it("is sleepy from 22:00 until 05:00", () => {
    expect(isSleepyHour(22)).toBe(true);
    expect(isSleepyHour(23)).toBe(true);
    expect(isSleepyHour(0)).toBe(true);
    expect(isSleepyHour(4)).toBe(true);
  });

  it("is awake through the day and evening", () => {
    expect(isSleepyHour(5)).toBe(false);
    expect(isSleepyHour(12)).toBe(false);
    expect(isSleepyHour(21)).toBe(false);
  });
});

describe("waterPandaMood", () => {
  it("cheers once the goal is reached", () => {
    expect(waterPandaMood(15, 100)).toBe("cheer");
    expect(waterPandaMood(9, 125)).toBe("cheer");
  });

  it("stays idle below the goal", () => {
    expect(waterPandaMood(15, 99)).toBe("idle");
    expect(waterPandaMood(9, 0)).toBe("idle");
  });

  it("is sleepy at night even below the goal", () => {
    expect(waterPandaMood(23, 40)).toBe("sleepy");
  });

  it("sleepiness wins over the goal late at night", () => {
    expect(waterPandaMood(23, 100)).toBe("sleepy");
    expect(waterPandaMood(2, 100)).toBe("sleepy");
  });
});

describe("accessoryForBadges", () => {
  const badge = (badge_key: string) => ({ badge_key });

  it("is none without badges or without qualifying ones", () => {
    expect(accessoryForBadges([])).toBe("none");
    expect(accessoryForBadges([badge("week_first_petal"), badge("first_workout")])).toBe("none");
  });

  it("maps wins to accessories", () => {
    expect(accessoryForBadges([badge("week_new_best")])).toBe("medal");
    expect(accessoryForBadges([badge("month_dozen")])).toBe("medal");
    expect(accessoryForBadges([badge("week_hydration")])).toBe("hat");
    expect(accessoryForBadges([badge("month_sunny")])).toBe("hat");
    expect(accessoryForBadges([badge("rhythm_4")])).toBe("scarf");
    expect(accessoryForBadges([badge("week_habits")])).toBe("scarf");
  });

  it("wears the most recent qualifying win, skipping the rest", () => {
    expect(accessoryForBadges([badge("week_strong"), badge("rhythm_2")])).toBe("scarf");
    expect(accessoryForBadges([badge("week_hydration"), badge("week_new_best")])).toBe("hat");
    expect(accessoryForBadges([badge("week_new_best"), badge("week_hydration")])).toBe("medal");
  });
});

describe("buddyMoodFor", () => {
  it("squats for leg exercises", () => {
    expect(buddyMoodFor("strength", ["quadriceps", "glutes"])).toBe("squat");
    expect(buddyMoodFor("bodyweight", ["hamstrings", "calves"])).toBe("squat");
    expect(buddyMoodFor("strength", ["hip abductors"])).toBe("squat");
  });

  it("presses for upper-body work", () => {
    expect(buddyMoodFor("strength", ["chest", "triceps"])).toBe("press");
    expect(buddyMoodFor("assisted", ["lats", "biceps"])).toBe("press");
    expect(buddyMoodFor("strength", [])).toBe("press");
  });

  it("stretches for timed and cardio work, whatever it targets", () => {
    expect(buddyMoodFor("timed", ["glutes"])).toBe("stretch");
    expect(buddyMoodFor("cardio", ["quadriceps"])).toBe("stretch");
  });
});
