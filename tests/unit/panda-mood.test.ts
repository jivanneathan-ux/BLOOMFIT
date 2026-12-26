import { describe, expect, it } from "vitest";
import { isSleepyHour, waterPandaMood } from "@/lib/panda-mood";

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
