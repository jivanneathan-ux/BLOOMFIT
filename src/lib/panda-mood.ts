export type PandaMood = "idle" | "cheer" | "sleepy" | "dance" | "squat" | "press" | "stretch";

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

export type PandaAccessory = "none" | "medal" | "hat" | "scarf";

/** Badges whose win Pinky gets to wear. */
const ACCESSORIES: Record<string, Exclude<PandaAccessory, "none">> = {
  week_new_best: "medal",
  week_powerful: "medal",
  month_dozen: "medal",
  rhythm_8: "medal",
  rhythm_12: "medal",
  week_hydration: "hat",
  month_sunny: "hat",
  rhythm_2: "scarf",
  rhythm_4: "scarf",
  week_habits: "scarf",
  week_recovery: "scarf",
};

export type BuddyMood = "squat" | "press" | "stretch";

const LEG_HINTS = ["quad", "glute", "hamstring", "calf", "calves", "leg", "hip", "adductor", "abductor"];

/** How Pinky trains along beside an exercise: legs squat, arms press, the rest stretch. */
export function buddyMoodFor(kind: string, muscles: string[]): BuddyMood {
  if (kind === "timed" || kind === "cardio") return "stretch";
  const legs = muscles.some((muscle) => LEG_HINTS.some((hint) => muscle.toLowerCase().includes(hint)));
  return legs ? "squat" : "press";
}

/** The accessory from her most recent qualifying badge, newest first. */
export function accessoryForBadges(badges: { badge_key: string }[]): PandaAccessory {
  for (const badge of badges) {
    const accessory = ACCESSORIES[badge.badge_key];
    if (accessory) return accessory;
  }
  return "none";
}
