import { weekdayOf, type IsoDate } from "./dates";
import type { Enums } from "./supabase/database.types";

export type ReminderKind = Enums<"reminder_kind">;

export interface Reminder {
  kind: ReminderKind;
  is_enabled: boolean;
  /** "HH:MM" in her own time zone. */
  times: string[];
  /** 1 is Monday, 7 is Sunday. */
  days: number[];
}

interface ReminderInfo {
  label: string;
  /** Shown in the settings. */
  hint: string;
  /** Shown on the lock screen, so it never mentions anything personal. */
  title: string;
  body: string;
  url: string;
}

export const REMINDER_KINDS = [
  "breakfast",
  "lunch",
  "dinner",
  "water",
  "gym",
  "weekly_measurement",
  "weekly_summary",
  "recovery",
  "post_workout",
  "new_note",
] as const;

export const REMINDER_INFO: Record<ReminderKind, ReminderInfo> = {
  breakfast: {
    label: "Breakfast",
    hint: "Skipped once breakfast is in your diary",
    title: "Good morning 🍓",
    body: "Something warm and filling is a lovely start.",
    url: "/nutrition",
  },
  lunch: {
    label: "Lunch",
    hint: "Skipped once lunch is in your diary",
    title: "Lunch time 🥗",
    body: "Take a real break and enjoy your meal.",
    url: "/nutrition",
  },
  dinner: {
    label: "Dinner",
    hint: "Skipped once dinner is in your diary",
    title: "Dinner time 🍲",
    body: "You looked after a lot today. Now it's your turn.",
    url: "/nutrition",
  },
  water: {
    label: "Water",
    hint: "Stops when you reach your goal",
    title: "A little sip? 💧",
    body: "Your flower would love some water, and so would you.",
    url: "/water",
  },
  gym: {
    label: "Gym",
    hint: "Quiet on rest days",
    title: "Your workout is ready 🌸",
    body: "Go at your own pace. Showing up is already enough.",
    url: "/workouts",
  },
  weekly_measurement: {
    label: "Weekly check-in",
    hint: "Skipped if you checked in recently",
    title: "A gentle check-in",
    body: "Only if you feel like it today.",
    url: "/progress",
  },
  weekly_summary: {
    label: "Weekly summary",
    hint: "A look back at your week",
    title: "Your week in flowers 🌷",
    body: "See what you grew this week.",
    url: "/progress/reports",
  },
  recovery: {
    label: "Recovery",
    hint: "Time to stretch, rest or breathe",
    title: "A softer day 🌙",
    body: "Stretch, breathe or do nothing at all. It all counts.",
    url: "/habits",
  },
  post_workout: {
    label: "After workouts",
    hint: "Shower, food and rest nudges once you finish training",
    title: "Workout done 🌸",
    body: "Time to look after yourself, beautiful.",
    url: "/workouts",
  },
  new_note: {
    label: "Little notes",
    hint: "When someone sends you a note",
    title: "A little note for you 💌",
    body: "Open BLOOMFIT to read it.",
    url: "/notes",
  },
};

/** Settings show sorted, readable days: "Every day", "Weekdays" or "Mon, Wed". */
const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
export function daysLabel(days: number[]) {
  const sorted = [...days].sort((a, b) => a - b);
  const key = sorted.join("");
  if (key === "1234567") return "Every day";
  if (key === "12345") return "Weekdays";
  if (key === "67") return "Weekends";
  return sorted.map((day) => DAY_NAMES[day - 1]).join(", ");
}

/** "18:30" becomes "6:30 pm". */
export function timeLabel(time: string) {
  const [hours, minutes] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "am" : "pm"}`;
}

const minutesOf = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};

const FRESH_MINUTES = 120;

/**
 * The reminder to show inside the app: the latest one that came up in the last two
 * hours and is not done yet. It works without any notification permission.
 */
export function dueReminder(
  reminders: Reminder[],
  { today, minutes, done }: { today: IsoDate; minutes: number; done: Partial<Record<ReminderKind, boolean>> },
): ReminderKind | null {
  const weekday = weekdayOf(today);
  let latest: { kind: ReminderKind; at: number } | null = null;
  for (const { kind, is_enabled, times, days } of reminders) {
    if (
      !is_enabled ||
      kind === "new_note" ||
      kind === "post_workout" ||
      done[kind] ||
      !days.includes(weekday)
    )
      continue;
    for (const time of times) {
      const at = minutesOf(time);
      if (at <= minutes && minutes - at < FRESH_MINUTES && (!latest || at > latest.at)) latest = { kind, at };
    }
  }
  return latest?.kind ?? null;
}
