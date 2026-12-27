/**
 * What a "Download my data" file contains. Pure helpers, so the shape can be
 * tested without a database.
 *
 * Every table her account can read under row level security is included,
 * except push_subscriptions: those rows hold device endpoints and keys, which
 * are closer to passwords than to memories. Progress photo files are not
 * included either — their rows are listed, but the pictures stay in the
 * private gallery, where they can be downloaded one by one.
 */
export const EXPORT_TABLES = [
  "achievements",
  "body_measurements",
  "food_entries",
  "habit_definitions",
  "habit_logs",
  "meal_plans",
  "message_states",
  "notification_preferences",
  "personal_messages",
  "profiles",
  "progress_photos",
  "saved_foods",
  "user_permissions",
  "water_logs",
  "workout_care_reminders",
  "workout_exercises",
  "workout_logs",
  "workout_plans",
  "workout_set_logs",
] as const;

export type ExportTable = (typeof EXPORT_TABLES)[number];

export const EXPORT_NOTE =
  "BLOOMFIT records export. Progress photo files are not included (their rows are listed under progress_photos), " +
  "and push device registrations are left out on purpose. Keep this file somewhere private: it is a copy of the diary.";

export interface ExportPayload {
  app: "BLOOMFIT";
  exported_at: string;
  user_id: string;
  note: string;
  sections: Record<string, unknown[]>;
}

export function buildExportPayload(input: {
  userId: string;
  exportedAt: string;
  sections: Record<string, unknown[]>;
}): ExportPayload {
  return {
    app: "BLOOMFIT",
    exported_at: input.exportedAt,
    user_id: input.userId,
    note: EXPORT_NOTE,
    sections: input.sections,
  };
}

/** bloomfit-export-2026-12-25.json */
export function exportFilename(date: Date): string {
  return `bloomfit-export-${date.toISOString().slice(0, 10)}.json`;
}
