"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { requirePrimary, requireSupporter, requireViewer } from "@/lib/auth/viewer";
import { AVATAR_BUCKET, PHOTO_BUCKET } from "@/lib/data/progress";
import { isPushConfigured, sendPush } from "@/lib/push";
import { SHARE_KEYS, type ShareKey } from "@/lib/sharing";
import {
  budgetSchema,
  inviteCode,
  profileSchema,
  pushSubscriptionSchema,
  reminderSchema,
  targetsSchema,
  themeSchema,
  type ReminderInput,
} from "@/lib/validation/schemas";
import { requiredText } from "@/lib/validation/common";
import type { ActionResult } from "./result";
import { databaseFailure, done, failure, invalid, refreshApp, success } from "./support";

/* ---- Profile and goals -------------------------------------------------- */

export async function saveProfile(input: z.input<typeof profileSchema>): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await viewer.supabase.from("profiles").update(parsed.data).eq("id", viewer.userId);
  if (error) return databaseFailure(error, "save profile");
  refreshApp();
  return done();
}

export async function saveDisplayName(name: string): Promise<ActionResult> {
  const viewer = await requireViewer();
  const parsed = requiredText(60, "What should we call you?").safeParse(name);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await viewer.supabase
    .from("profiles")
    .update({ display_name: parsed.data })
    .eq("id", viewer.userId);
  if (error) return databaseFailure(error, "save name");
  refreshApp();
  return done();
}

export async function saveTargets(input: z.input<typeof targetsSchema>): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = targetsSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await viewer.supabase.from("profiles").update(parsed.data).eq("id", viewer.userId);
  if (error) return databaseFailure(error, "save targets");
  refreshApp();
  return done();
}

export async function saveBudgets(input: z.input<typeof budgetSchema>): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = budgetSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await viewer.supabase.from("profiles").update(parsed.data).eq("id", viewer.userId);
  if (error) return databaseFailure(error, "save budgets");
  refreshApp();
  return done();
}

export async function saveTheme(theme: string): Promise<ActionResult> {
  const viewer = await requireViewer();
  const parsed = themeSchema.safeParse(theme);
  if (!parsed.success) return failure("Please choose a theme.");
  const { error } = await viewer.supabase
    .from("profiles")
    .update({ theme: parsed.data })
    .eq("id", viewer.userId);
  if (error) return databaseFailure(error, "save theme");
  refreshApp();
  return done();
}

export async function markWelcomed(): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { error } = await viewer.supabase
    .from("profiles")
    .update({ welcomed_at: new Date().toISOString() })
    .eq("id", viewer.userId)
    .is("welcomed_at", null);
  if (error) return databaseFailure(error, "welcome");
  refreshApp();
  return done();
}

/* ---- Sharing ------------------------------------------------------------ */

export async function setSharing(key: ShareKey, shared: boolean): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!SHARE_KEYS.includes(key)) return failure("Please refresh and try again.");
  const change: Partial<Record<ShareKey, boolean>> = { [key]: shared === true };
  const { data, error } = await viewer.supabase
    .from("user_permissions")
    .update(change)
    .eq("owner_id", viewer.userId)
    .eq("is_active", true)
    .select("id");
  if (error) return databaseFailure(error, "change sharing");
  if (data.length === 0) return failure("You aren't connected to anyone right now.");
  refreshApp();
  return done();
}

export async function inviteSupporter(): Promise<ActionResult<string>> {
  const viewer = await requirePrimary();
  const { data, error } = await viewer.supabase.rpc("create_supporter_invite");
  if (error?.code === "23505") return failure("Someone is already connected.");
  if (error) return databaseFailure(error, "invite supporter");
  return success(data);
}

export async function acceptInvite(code: string): Promise<ActionResult> {
  const viewer = await requireSupporter();
  const parsed = inviteCode.safeParse(code);
  if (!parsed.success) return invalid(parsed.error);
  const { data, error } = await viewer.supabase.rpc("accept_supporter_invite", { p_code: parsed.data });
  if (error?.code === "23505") return failure("You're already connected.");
  if (error) return databaseFailure(error, "accept invite");
  if (!data) return failure("That code isn't valid, or it has already been used.");
  refreshApp();
  return done();
}

export async function disconnectPartner(): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { error } = await viewer.supabase.rpc("disconnect_partner");
  if (error) return databaseFailure(error, "disconnect");
  refreshApp();
  return done();
}

/* ---- Reminders ---------------------------------------------------------- */

export async function saveReminder(input: ReminderInput): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = reminderSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { kind, is_enabled } = parsed.data;
  const times = [...new Set(parsed.data.times)].sort();
  if (is_enabled && kind !== "new_note" && kind !== "post_workout" && times.length === 0)
    return failure("Choose at least one time first.");
  const { error } = await viewer.supabase
    .from("notification_preferences")
    .upsert(
      { user_id: viewer.userId, kind, is_enabled, times, days: [...new Set(parsed.data.days)].sort() },
      { onConflict: "user_id,kind" },
    );
  if (error) return databaseFailure(error, "save reminder");
  refreshApp();
  return done();
}

export async function registerDevice(subscription: unknown, userAgent: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = pushSubscriptionSchema.safeParse(subscription);
  if (!parsed.success) return failure("This browser gave an unexpected answer. Please try again.");
  const { error } = await viewer.supabase.rpc("register_push_device", {
    p_endpoint: parsed.data.endpoint,
    p_p256dh: parsed.data.keys.p256dh,
    p_auth_key: parsed.data.keys.auth,
    p_user_agent: String(userAgent).slice(0, 300),
  });
  if (error) return databaseFailure(error, "register device");
  refreshApp();
  return done();
}

export async function forgetDevice(endpoint: string): Promise<ActionResult> {
  const viewer = await requireViewer();
  const { error } = await viewer.supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", viewer.userId)
    .eq("endpoint", String(endpoint));
  if (error) return databaseFailure(error, "forget device");
  refreshApp();
  return done();
}

/** Proves that notifications reach her phone, right after switching them on. */
export async function sendTestNotification(): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!isPushConfigured()) return failure("Notifications aren't set up on the server yet.");
  const { data, error } = await viewer.supabase
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth_key")
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "find devices");
  if (data.length === 0) return failure("Please allow notifications on this phone first.");
  const message = {
    title: "Hello, beautiful 🌷",
    body: "Your reminders will look like this.",
    url: "/settings",
    tag: "test",
  };
  const { sent } = await sendPush(data.map((target) => ({ target, message })));
  return sent > 0
    ? done()
    : failure("The notification didn't go through. Try switching notifications off and on again.");
}

/* ---- Account ------------------------------------------------------------ */

/** Removes every stored photo first, then the account and everything that belongs to it. */
export async function deleteAccount(confirmation: string): Promise<ActionResult> {
  const viewer = await requireViewer();
  if (confirmation.trim().toUpperCase() !== "DELETE") return failure('Type "DELETE" to confirm.');

  for (const bucket of [PHOTO_BUCKET, AVATAR_BUCKET]) {
    const storage = viewer.supabase.storage.from(bucket);
    while (true) {
      const { data, error } = await storage.list(viewer.userId, { limit: 100 });
      if (error) return failure("Your photos couldn't be removed, so nothing was deleted. Please try again.");
      if (data.length === 0) break;
      const removed = await storage.remove(data.map((file) => `${viewer.userId}/${file.name}`));
      if (removed.error || removed.data.length === 0)
        return failure("Your photos couldn't be removed, so nothing was deleted. Please try again.");
    }
  }
  const { error } = await viewer.supabase.rpc("delete_my_account");
  if (error) return databaseFailure(error, "delete account");
  const store = await cookies();
  for (const { name } of store.getAll()) if (name.startsWith("sb-")) store.delete(name);
  return done();
}
