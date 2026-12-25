import { dayIndex, type IsoDate } from "./dates";
import type { Enums } from "./supabase/database.types";

const DAILY_MESSAGES = [
  "You're blooming beautifully! 🌸",
  "Strong girls need rest too.",
  "Every little step counts.",
  "Your progress is worth celebrating.",
  "Today is another chance to show up for yourself.",
];

/** One message per day, the same all day long. */
export const dailyMessage = (today: IsoDate) => DAILY_MESSAGES[dayIndex(today) % DAILY_MESSAGES.length];

export type MessageKind = Enums<"message_kind">;

export const MESSAGE_KINDS: { kind: MessageKind; label: string; hint: string }[] = [
  { kind: "encouragement", label: "Daily encouragement", hint: "A few warm words for today" },
  { kind: "weekly_note", label: "Weekly love note", hint: "Something longer to come back to" },
  { kind: "workout_motivation", label: "Workout motivation", hint: "A little push before the gym" },
  { kind: "personal", label: "Personal message", hint: "Anything you want to say" },
];

export const messageKindLabel = (kind: MessageKind) =>
  MESSAGE_KINDS.find((entry) => entry.kind === kind)?.label ?? "Note";

/** One-tap lines the supporter can add to a note he is writing. */
export const NOTE_QUICK_PHRASES: string[] = [
  "Proud of you, always. 🌷",
  "One day at a time — you've got this.",
  "Rest is part of the training too. 💤",
  "Small steps add up. Look how far you've come.",
  "I'm rooting for you today. 💪",
  "Drink some water for me, okay? 💧",
  "Whatever today brings, I'm here.",
  "You make hard things look graceful.",
];

/** Starting points for the supporter. Nothing is ever sent on its own. */
export const NOTE_IDEAS: Record<MessageKind, string[]> = {
  encouragement: [
    "Hey beautiful, I'm proud of you. Remember that you don't need to be perfect. Just take care of yourself and enjoy the journey. I love you. ❤️",
    "You're blooming beautifully! 🌸",
    "Every little step counts, and I notice all of yours.",
  ],
  weekly_note: [
    "Another week of you looking after yourself. I'm so proud of the way you keep showing up.",
    "Strong girls need rest too. Take this weekend slowly, you've earned it.",
  ],
  workout_motivation: [
    "Go and enjoy your workout. Leave when it feels good, not when you're empty.",
    "You're stronger than last month. Have fun in there today!",
  ],
  personal: ["Your progress is worth celebrating, and so are you."],
};
