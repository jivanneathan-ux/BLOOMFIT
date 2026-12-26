/** The switches she controls. Every one starts off, and the database enforces them. */
export const SHARE_KEYS = [
  "share_achievements",
  "share_workouts",
  "share_live_workout",
  "share_habits",
  "share_water",
  "share_nutrition",
  "share_weight",
  "share_read_receipts",
] as const;
export type ShareKey = (typeof SHARE_KEYS)[number];

export const SHARE_INFO: Record<ShareKey, { label: string; description: string }> = {
  share_achievements: {
    label: "Flower and badges",
    description: "This month's flower and the badges you earn",
  },
  share_workouts: {
    label: "Workout count",
    description: "How many sessions you finished this week, no details",
  },
  share_live_workout: {
    label: "Live training",
    description: "Shows when a workout is in progress, so he can cheer you on. Nothing else",
  },
  share_habits: {
    label: "Habit total",
    description: "How many habits you completed this week, not which ones",
  },
  share_water: { label: "Water days", description: "On how many days you reached your goal" },
  share_nutrition: {
    label: "Weekly food averages",
    description: "Average calories and protein, never your diary",
  },
  share_weight: {
    label: "Latest weight",
    description: "Your most recent weight only, never measurements or photos",
  },
  share_read_receipts: {
    label: "When you read a note",
    description: "Shows the sender when a note was opened",
  },
};
