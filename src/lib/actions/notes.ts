"use server";

import { after } from "next/server";
import { requirePrimary, requireSupporter, requireViewer } from "@/lib/auth/viewer";
import { getLiveWorkout, type LiveWorkout } from "@/lib/data/notes";
import { isPushConfigured, sendPush } from "@/lib/push";
import { REMINDER_INFO } from "@/lib/reminders";
import { createAdminClient } from "@/lib/supabase/admin";
import { uuid } from "@/lib/validation/common";
import { noteSchema } from "@/lib/validation/schemas";
import type { ActionResult } from "./result";
import { databaseFailure, done, failure, invalid, refreshApp, success } from "./support";

/** Polled by his training card. Reads only, and never refreshes the page. */
export async function fetchLiveWorkout(): Promise<ActionResult<LiveWorkout | null>> {
  const viewer = await requireSupporter();
  try {
    return success(await getLiveWorkout(viewer));
  } catch (error) {
    return failure(error instanceof Error ? error.message : "Could not check training just now.");
  }
}

export async function sendNote(input: {
  kind: string;
  title: string;
  body: string;
  deliver_at?: string | null;
}): Promise<ActionResult> {
  const viewer = await requireSupporter();
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);

  const link = await viewer.supabase
    .from("user_permissions")
    .select("owner_id")
    .eq("supporter_id", viewer.userId)
    .eq("is_active", true)
    .maybeSingle();
  if (link.error) return databaseFailure(link.error, "find connection");

  // Without a connection the note waits, and reaches her when she joins.
  const recipient = link.data?.owner_id ?? null;
  const now = new Date();
  const deliverAt = parsed.data.deliver_at ? new Date(parsed.data.deliver_at) : now;
  const scheduled = deliverAt.getTime() > now.getTime() + 1000;
  const { error } = await viewer.supabase.from("personal_messages").insert({
    kind: parsed.data.kind,
    title: parsed.data.title,
    body: parsed.data.body,
    sender_id: viewer.userId,
    recipient_id: recipient,
    deliver_at: deliverAt.toISOString(),
    // Immediate notes are announced below, so the cron route must not send them again.
    notified_at: scheduled ? null : now.toISOString(),
  });
  if (error) return databaseFailure(error, "send note");

  if (recipient && !scheduled) after(() => announceNote(recipient));
  refreshApp();
  return done();
}

/** The notification never contains the note itself, because lock screens are public. */
async function announceNote(recipient: string) {
  const admin = createAdminClient();
  if (!admin || !isPushConfigured()) return;
  const preference = await admin
    .from("notification_preferences")
    .select("is_enabled")
    .eq("user_id", recipient)
    .eq("kind", "new_note")
    .maybeSingle();
  if (!preference.data?.is_enabled) return;
  const { title, body, url } = REMINDER_INFO.new_note;
  const { data } = await admin
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth_key")
    .eq("user_id", recipient);
  await sendPush(
    (data ?? []).map((target) => ({
      target,
      message: { title, body, url, tag: "new-note" },
    })),
  );
}

export async function markNoteRead(id: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { data: updated, error: updateError } = await viewer.supabase
    .from("message_states")
    .update({ read_at: new Date().toISOString() })
    .eq("message_id", id)
    .eq("user_id", viewer.userId)
    .is("read_at", null)
    .select("message_id");
  if (updateError) return databaseFailure(updateError, "mark note read");
  if (updated.length === 0) {
    const { error } = await viewer.supabase
      .from("message_states")
      .upsert(
        { message_id: id, user_id: viewer.userId, read_at: new Date().toISOString() },
        { onConflict: "message_id,user_id", ignoreDuplicates: true },
      );
    if (error) return databaseFailure(error, "mark note read");
  }
  refreshApp();
  return done();
}

export async function setNoteFavourite(id: string, favourite: boolean): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { data, error } = await viewer.supabase
    .from("message_states")
    .update({ is_favourite: favourite === true })
    .eq("message_id", id)
    .eq("user_id", viewer.userId)
    .select("message_id");
  if (error) return databaseFailure(error, "favourite note");
  if (data.length === 0) {
    const inserted = await viewer.supabase.from("message_states").insert({
      message_id: id,
      user_id: viewer.userId,
      is_favourite: favourite === true,
      read_at: new Date().toISOString(),
    });
    if (inserted.error) return databaseFailure(inserted.error, "favourite note");
  }
  refreshApp();
  return done();
}

/** She can delete a note she received, and he can take back one he sent. */
export async function deleteNote(id: string): Promise<ActionResult> {
  const viewer = await requireViewer();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { error } = await viewer.supabase.from("personal_messages").delete().eq("id", id);
  if (error) return databaseFailure(error, "delete note");
  refreshApp();
  return done();
}
