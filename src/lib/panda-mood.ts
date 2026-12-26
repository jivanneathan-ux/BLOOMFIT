export type PandaMood = "idle" | "cheer" | "sleepy" | "dance";

/** Pinky winds down late at night. */
export function isSleepyHour(hour: number): boolean {
  return hour >= 22 || hour < 5;
}

/**
 * How Pinky feels on the water card: sleepy late at night, cheering once
 * the day's water goal is reached, and her usual self the rest of the time.
 */
export function waterPandaMood(hour: number, sharePercent: number): PandaMood {
  if (isSleepyHour(hour)) return "sleepy";
  if (sharePercent >= 100) return "cheer";
  return "idle";
}
