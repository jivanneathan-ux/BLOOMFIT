import { createHash, timingSafeEqual } from "node:crypto";
import { announceDueAftercare } from "@/lib/due-aftercare";
import { announceDueNotes } from "@/lib/due-notes";
import { isPushConfigured, sendPush } from "@/lib/push";
import { REMINDER_INFO } from "@/lib/reminders";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Sends the reminders that are due. A schedule in the database calls this every few
 * minutes with a shared secret, see docs/NOTIFICATIONS.md. It answers with counts only.
 */
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return answer({ error: "Not configured" }, 503);
  if (!sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`))
    return answer({ error: "Unauthorized" }, 401);

  const admin = createAdminClient();
  if (!admin || !isPushConfigured()) return answer({ error: "Not configured" }, 503);

  const { data, error } = await admin.rpc("claim_due_reminders");
  if (error) {
    console.error("[bloomfit] claim reminders", error.code, error.message);
    return answer({ error: "Could not load reminders" }, 500);
  }
  const result = await sendPush(
    data.map(({ kind, endpoint, p256dh, auth_key }) => {
      const { title, body, url } = REMINDER_INFO[kind];
      return { target: { endpoint, p256dh, auth_key }, message: { title, body, url, tag: kind } };
    }),
  );
  const notes = await announceDueNotes();
  const aftercare = await announceDueAftercare();
  return answer(
    {
      sent: result.sent + notes.sent + aftercare.sent,
      expired: result.expired + notes.expired + aftercare.expired,
    },
    200,
  );
}

const answer = (body: object, status: number) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

/** Compares fixed-length hashes, so the time it takes says nothing about the secret. */
function sameSecret(given: string, expected: string) {
  const hash = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(hash(given), hash(expected));
}
