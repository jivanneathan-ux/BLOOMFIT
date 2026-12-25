import "server-only";
import { sendPush } from "@/lib/push";
import { REMINDER_INFO } from "@/lib/reminders";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Pushes notes whose scheduled delivery time has arrived.
 * Claiming stamps notified_at in the same update, so a note is only ever
 * announced once, and notes she turned new-note notifications off for are
 * still marked claimed (she will see them in her letterbox anyway).
 */
export async function announceDueNotes() {
  const admin = createAdminClient();
  if (!admin) return { sent: 0, expired: 0 };

  const now = new Date().toISOString();
  const { data: claimed, error } = await admin
    .from("personal_messages")
    .update({ notified_at: now })
    .is("notified_at", null)
    .not("recipient_id", "is", null)
    .lte("deliver_at", now)
    .select("recipient_id");
  if (error) {
    console.error("[bloomfit] claim due notes", error.code, error.message);
    return { sent: 0, expired: 0 };
  }
  const recipients = [...new Set((claimed ?? []).map((note) => note.recipient_id).filter(Boolean))];
  if (recipients.length === 0) return { sent: 0, expired: 0 };

  const { data: preferences } = await admin
    .from("notification_preferences")
    .select("user_id")
    .eq("kind", "new_note")
    .eq("is_enabled", true)
    .in("user_id", recipients);
  const enabled = (preferences ?? []).map((preference) => preference.user_id);
  if (enabled.length === 0) return { sent: 0, expired: 0 };

  const { data: devices } = await admin
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth_key")
    .in("user_id", enabled);
  const { title, body, url } = REMINDER_INFO.new_note;
  return sendPush(
    (devices ?? []).map((target) => ({ target, message: { title, body, url, tag: "new-note" } })),
  );
}
