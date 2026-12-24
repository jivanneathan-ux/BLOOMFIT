import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import { VAPID_PUBLIC_KEY } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export interface PushTarget {
  endpoint: string;
  p256dh: string;
  auth_key: string;
}

export interface PushMessage {
  title: string;
  body: string;
  url: string;
  tag: string;
}

/** Reasons a push service gives for a subscription that will never work again. */
const DEAD_REASONS = new Set(["BadWebPushToken", "BadDeviceToken", "DeviceTokenNotForTopic", "Unregistered"]);

/** Reads only the provider's short reason code, never the endpoint or payload. */
function failureReason(error: unknown): string | undefined {
  const body = (error as { body?: unknown }).body;
  if (typeof body !== "string") return undefined;
  try {
    const parsed = JSON.parse(body) as { reason?: unknown };
    return typeof parsed.reason === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(parsed.reason)
      ? parsed.reason
      : undefined;
  } catch {
    return undefined;
  }
}

/** Sending needs both VAPID keys and the service role key. Without them the app still works. */
export function isPushConfigured() {
  return Boolean(VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Sends to several devices and forgets the ones that no longer exist. */
export async function sendPush(messages: { target: PushTarget; message: PushMessage }[]) {
  const admin = createAdminClient();
  if (!isPushConfigured() || !admin || messages.length === 0) return { sent: 0, expired: 0 };

  setVapidDetails(
    process.env.VAPID_SUBJECT || "mailto:hello@example.com",
    VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY!,
  );

  const gone: string[] = [];
  const results = await Promise.allSettled(
    messages.map(async ({ target, message }) => {
      try {
        await sendNotification(
          { endpoint: target.endpoint, keys: { p256dh: target.p256dh, auth: target.auth_key } },
          JSON.stringify(message),
          { TTL: 60 * 60, urgency: "normal", topic: message.tag.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) },
        );
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        const reason = failureReason(error);
        if (status === 404 || status === 410 || (reason !== undefined && DEAD_REASONS.has(reason))) {
          gone.push(target.endpoint);
        } else {
          console.error("[bloomfit] push delivery failed", status ?? "network", reason ?? "unknown");
        }
        throw error;
      }
    }),
  );
  if (gone.length > 0) await admin.from("push_subscriptions").delete().in("endpoint", gone);
  return { sent: results.filter((result) => result.status === "fulfilled").length, expired: gone.length };
}
