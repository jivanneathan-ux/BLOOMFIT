import "server-only";
import { CARE_STEP_INFO, isCareStep, type CareStep } from "@/lib/aftercare";
import { sendPush } from "@/lib/push";
import { createAdminClient } from "@/lib/supabase/admin";

/** Steps older than this are quietly dropped instead of nagging her late. */
const FRESH_MS = 3 * 60 * 60_000;

/**
 * Pushes the aftercare nudges whose time has come (shower, eat, rest).
 * Claiming stamps sent_at in the same update, so each step is announced once;
 * steps for anyone who has not switched “After workouts” on are claimed too,
 * so they never pile up and arrive hours later.
 */
export async function announceDueAftercare() {
  const admin = createAdminClient();
  if (!admin) return { sent: 0, expired: 0 };

  const now = new Date();
  const nowIso = now.toISOString();
  const freshAfter = new Date(now.getTime() - FRESH_MS).toISOString();

  const stale = await admin
    .from("workout_care_reminders")
    .update({ sent_at: nowIso })
    .is("sent_at", null)
    .lte("due_at", freshAfter)
    .select("id");
  if (stale.error) {
    console.error("[bloomfit] expire stale aftercare", stale.error.code, stale.error.message);
    return { sent: 0, expired: 0 };
  }

  const { data: claimed, error } = await admin
    .from("workout_care_reminders")
    .update({ sent_at: nowIso })
    .is("sent_at", null)
    .lte("due_at", nowIso)
    .gt("due_at", freshAfter)
    .select("user_id, step, workout_log_id");
  if (error) {
    console.error("[bloomfit] claim due aftercare", error.code, error.message);
    return { sent: 0, expired: stale.data?.length ?? 0 };
  }
  const rows = (claimed ?? []).filter((row) => isCareStep(row.step) && CARE_STEP_INFO[row.step].push);
  if (rows.length === 0) return { sent: 0, expired: stale.data?.length ?? 0 };

  const { data: preferences } = await admin
    .from("notification_preferences")
    .select("user_id")
    .eq("kind", "post_workout")
    .eq("is_enabled", true)
    .in(
      "user_id",
      rows.map((row) => row.user_id),
    );
  const enabled = new Set((preferences ?? []).map((preference) => preference.user_id));
  const due = rows.filter((row) => enabled.has(row.user_id));
  if (due.length === 0) return { sent: 0, expired: stale.data?.length ?? 0 };

  const { data: devices } = await admin
    .from("push_subscriptions")
    .select("user_id, endpoint, p256dh, auth_key")
    .in(
      "user_id",
      due.map((row) => row.user_id),
    );
  const byUser = new Map<string, { endpoint: string; p256dh: string; auth_key: string }[]>();
  for (const device of devices ?? []) {
    const list = byUser.get(device.user_id) ?? [];
    list.push(device);
    byUser.set(device.user_id, list);
  }

  const messages = due.flatMap((row) => {
    const step = row.step as CareStep;
    const push = CARE_STEP_INFO[step].push;
    if (!push) return [];
    return (byUser.get(row.user_id) ?? []).map((target) => ({
      target,
      message: {
        ...push,
        url: step === "eat" ? "/nutrition" : `/workouts/session/${row.workout_log_id}`,
        tag: `aftercare-${step}`,
      },
    }));
  });
  const result = await sendPush(messages);
  return { sent: result.sent, expired: (stale.data?.length ?? 0) + result.expired };
}
