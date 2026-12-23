import "server-only";
import { cache } from "react";
import type { Viewer } from "@/lib/auth/viewer";
import { addDays } from "@/lib/dates";
import { dueReminder, REMINDER_KINDS, type Reminder, type ReminderKind } from "@/lib/reminders";
import { rows } from "./query";

/** Her reminders in a fixed order. All of them start switched off. */
export const getReminders = cache(async (viewer: Viewer): Promise<Reminder[]> => {
  const saved = await rows(
    viewer.supabase
      .from("notification_preferences")
      .select("kind, is_enabled, times, days")
      .eq("user_id", viewer.userId),
    "your reminders",
  );
  return REMINDER_KINDS.map((kind) => {
    const row = saved.find((entry) => entry.kind === kind);
    return {
      kind,
      is_enabled: row?.is_enabled ?? false,
      times: (row?.times ?? []).map((time) => time.slice(0, 5)).sort(),
      days: row?.days ?? [1, 2, 3, 4, 5, 6, 7],
    };
  });
});

/** The addresses of the phones and browsers that receive her notifications. */
export async function getDevices(viewer: Viewer): Promise<string[]> {
  const devices = await rows(
    viewer.supabase.from("push_subscriptions").select("endpoint").eq("user_id", viewer.userId),
    "your devices",
  );
  return devices.map((device) => device.endpoint);
}

/**
 * The reminder to show on the home page, if one is due. `done` holds what the page
 * already knows, so only the weekly check-in needs a look at the database.
 */
export async function getNudge(
  viewer: Viewer,
  done: Partial<Record<ReminderKind, boolean>>,
): Promise<ReminderKind | null> {
  const due = dueReminder(await getReminders(viewer), { today: viewer.today, minutes: viewer.minutes, done });
  if (due !== "weekly_measurement") return due;
  const recent = await rows(
    viewer.supabase
      .from("body_measurements")
      .select("id")
      .eq("user_id", viewer.userId)
      .gt("measured_on", addDays(viewer.today, -5))
      .limit(1),
    "your check-ins",
  );
  return recent.length > 0 ? null : due;
}
