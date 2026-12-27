import { z } from "zod";
import { HABIT_CATEGORIES, HABIT_ICONS } from "@/lib/habits";
import {
  integer,
  isoDate,
  mealSlot,
  number,
  optionalInteger,
  optionalNumber,
  optionalText,
  requiredText,
  uuid,
} from "./common";

/* ---- Account ------------------------------------------------------------ */

export const PASSWORD_MIN = 8;
const email = z.string().trim().toLowerCase().pipe(z.email("Please enter a valid email address").max(254));
const newPassword = z
  .string()
  .min(PASSWORD_MIN, `Please use at least ${PASSWORD_MIN} characters`)
  // bcrypt ignores everything after 72 bytes, so a longer password would give false comfort.
  .refine((value) => new TextEncoder().encode(value).length <= 72, "Please use a slightly shorter password")
  .refine((value) => new Set(value).size >= 4, "Please choose something a little harder to guess");

export const inviteCode = z
  .string()
  .trim()
  .min(6, "Please enter your invitation code")
  .max(64, "That code looks too long");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Please enter your password").max(200),
});
export const registerSchema = z.object({
  invite_code: inviteCode,
  display_name: optionalText(60),
  email,
  password: newPassword,
});
export const forgotSchema = z.object({ email });
export const resetSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((value) => value.password === value.confirm, {
    path: ["confirm"],
    message: "The two passwords don't match yet",
  });
export const changePasswordSchema = z
  .object({
    current: z.string().min(1, "Please enter your current password"),
    password: newPassword,
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, {
    path: ["confirm"],
    message: "The two passwords don't match yet",
  });

/* ---- Profile ------------------------------------------------------------ */

export const profileSchema = z.object({
  display_name: requiredText(60, "What should we call you?"),
  age: optionalInteger(13, 120),
  height_cm: optionalNumber(90, 250),
  start_weight_kg: optionalNumber(25, 350),
  goal_weight_kg: optionalNumber(25, 350),
  workplace: optionalText(160),
  gym: optionalText(160),
  lifestyle_note: optionalText(300),
  primary_goal: optionalText(200),
  objectives: z.array(requiredText(160)).max(12, "Twelve objectives is plenty"),
  training_days_target: integer(0, 7),
});

export const targetsSchema = z.object({
  calorie_target: integer(1200, 5000, "Please choose between 1,200 and 5,000 kcal"),
  protein_target_g: integer(20, 400),
  carbs_target_g: integer(20, 800),
  fat_target_g: integer(15, 300),
  water_target_ml: integer(500, 6000),
});

export const budgetSchema = z.object({
  breakfast_budget: number(0, 10000),
  lunch_budget: number(0, 10000),
  dinner_budget: number(0, 10000),
  daily_budget: number(0, 50000),
  weekly_budget: number(0, 350000),
});

export const themeSchema = z.enum(["light", "night", "auto"]);
export type Theme = z.infer<typeof themeSchema>;

/* ---- Food --------------------------------------------------------------- */

const nutritionFields = {
  calories: number(0, 5000),
  protein_g: number(0, 500),
  carbs_g: number(0, 1000),
  fat_g: number(0, 500),
};
const foodFields = {
  name: requiredText(120, "What did you have?"),
  serving_label: requiredText(60, "For example: 1 bowl"),
  ...nutritionFields,
};

export const foodSchema = z.object({
  ...foodFields,
  category: requiredText(40, "For example: Rice bowl"),
  meal_type: mealSlot.nullable(),
  price_rm: optionalNumber(0, 10000),
  is_approximate: z.boolean(),
});
export type FoodInput = z.input<typeof foodSchema>;

export const diaryEntrySchema = z.object({
  ...foodFields,
  logged_on: isoDate,
  meal_type: mealSlot,
  servings: number(0.05, 50, "Please choose between 0.05 and 50 servings"),
  price_rm: optionalNumber(0, 10000),
  is_approximate: z.boolean(),
  note: optionalText(500),
  saved_food_id: uuid.nullish().transform((value) => value ?? null),
});
export type DiaryEntryInput = z.input<typeof diaryEntrySchema>;

export const plannedMealSchema = z.object({
  ...foodFields,
  planned_on: isoDate,
  meal_type: mealSlot,
  category: requiredText(40, "For example: Rice bowl"),
  price_rm: number(0, 10000),
  is_approximate: z.boolean(),
  note: optionalText(500),
  saved_food_id: uuid.nullish().transform((value) => value ?? null),
});
export type PlannedMealInput = z.input<typeof plannedMealSchema>;

/* ---- Workouts ----------------------------------------------------------- */

const exerciseKind = z.enum(["strength", "bodyweight", "assisted", "timed", "cardio"]);
export const readinessSchema = z.enum(["good", "tired", "sore"]);

export const planDaySchema = z.object({
  title: requiredText(80, "Give this day a name"),
  intensity: z.enum(["focus", "light", "rest"]),
  note: optionalText(500),
});

export const exerciseSchema = z
  .object({
    name: requiredText(80, "What's the exercise called?"),
    kind: exerciseKind,
    muscles: z.array(requiredText(40)).max(8, "Eight muscles at most"),
    sets: integer(1, 12),
    reps_min: optionalInteger(1, 200),
    reps_max: optionalInteger(1, 200),
    per_side: z.boolean(),
    duration_seconds: optionalInteger(5, 14400),
    rest_seconds: integer(0, 900),
    target_weight_kg: optionalNumber(0, 1000),
    note: optionalText(500),
    instructions: z.array(requiredText(400)).max(12, "Twelve steps at most"),
  })
  .refine((value) => value.reps_min === null || value.reps_max === null || value.reps_max >= value.reps_min, {
    path: ["reps_max"],
    message: "This should be the higher number",
  });
export type ExerciseInput = z.input<typeof exerciseSchema>;

export const setSchema = z.object({
  exercise_position: integer(0, 60),
  set_number: integer(1, 20),
  reps: optionalInteger(0, 500),
  weight_kg: optionalNumber(0, 1000),
  duration_seconds: optionalInteger(0, 14400),
  reps_in_reserve: optionalInteger(0, 10),
});
export type SetInput = z.input<typeof setSchema>;

/** Reminders keyed by exercise position. Blank entries are dropped, never stored. */
export const exerciseNotesSchema = z
  .record(z.string(), optionalText(500))
  .transform((notes) => {
    const cleaned: Record<string, string> = {};
    for (const [key, value] of Object.entries(notes)) {
      if (value) cleaned[key] = value;
    }
    return cleaned;
  })
  .refine((notes) => Object.keys(notes).every((key) => /^\d+$/.test(key) && Number(key) <= 60), {
    message: "Those exercise notes look out of place",
  })
  .refine((notes) => Object.keys(notes).length <= 61, {
    message: "Please keep fewer exercise notes",
  });

export const finishSchema = z.object({
  sets: z.array(setSchema).max(400),
  exercise_notes: exerciseNotesSchema.default({}),
  duration_seconds: integer(0, 86400),
  energy: optionalInteger(1, 5),
  note: optionalText(1000),
});

/* ---- Progress ----------------------------------------------------------- */

export const measurementSchema = z
  .object({
    measured_on: isoDate,
    weight_kg: optionalNumber(25, 350),
    waist_cm: optionalNumber(30, 250),
    hips_cm: optionalNumber(40, 250),
    thigh_cm: optionalNumber(20, 150),
    context: z.array(z.enum(["cycle", "salty_meal", "poor_sleep", "travel", "stress", "sore"])).max(6),
    note: optionalText(500),
  })
  .refine(
    (value) =>
      [value.weight_kg, value.waist_cm, value.hips_cm, value.thigh_cm].some((entry) => entry !== null),
    {
      path: ["form"],
      message: "Add at least one number. The rest can stay empty.",
    },
  );
export type MeasurementInput = z.input<typeof measurementSchema>;

export const photoSchema = z.object({
  taken_on: isoDate,
  pose: z.enum(["front", "side", "back", "other"]),
  note: optionalText(500),
});

/* ---- Habits and water --------------------------------------------------- */

export const waterAmount = integer(1, 5000, "Please choose between 1 and 5,000 ml");
export const waterGoal = integer(500, 6000, "Please choose between 500 and 6,000 ml");

export const habitSchema = z.object({
  name: requiredText(80, "What would you like to do?"),
  icon: z.enum(HABIT_ICONS),
  category: z.enum(HABIT_CATEGORIES),
});
export type HabitInput = z.input<typeof habitSchema>;

/* ---- Notes and reminders ------------------------------------------------ */

export const noteSchema = z
  .object({
    kind: z.enum(["encouragement", "weekly_note", "workout_motivation", "personal"]),
    title: optionalText(120),
    body: requiredText(4000, "Write her a few words first"),
    deliver_at: z.string().datetime({ offset: true }).nullable().optional(),
  })
  .refine((value) => !value.deliver_at || new Date(value.deliver_at).getTime() > Date.now() - 60_000, {
    path: ["deliver_at"],
    message: "Choose a time in the future",
  })
  .refine(
    (value) => !value.deliver_at || new Date(value.deliver_at).getTime() <= Date.now() + 366 * 86_400_000,
    { path: ["deliver_at"], message: "Choose a time within the next year" },
  );

export const reminderSchema = z.object({
  kind: z.enum([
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
  ]),
  is_enabled: z.boolean(),
  times: z
    .array(z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Please choose a time"))
    .max(8, "Eight times at most"),
  days: z.array(integer(1, 7)).min(1, "Choose at least one day").max(7),
});
export type ReminderInput = z.input<typeof reminderSchema>;

export const pushSubscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(300), auth: z.string().min(1).max(200) }),
});
