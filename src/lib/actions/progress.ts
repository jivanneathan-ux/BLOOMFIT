"use server";

import { requirePrimary, requireViewer, type Viewer } from "@/lib/auth/viewer";
import { AVATAR_BUCKET, PHOTO_BUCKET } from "@/lib/data/progress";
import { MAX_UPLOAD_BYTES, detectImage } from "@/lib/images";
import { uuid } from "@/lib/validation/common";
import { measurementSchema, photoSchema, type MeasurementInput } from "@/lib/validation/schemas";
import type { ActionResult } from "./result";
import { databaseFailure, done, failure, invalid, refreshApp } from "./support";

/* ---- Measurements ------------------------------------------------------- */

export async function saveMeasurement(id: string | null, input: MeasurementInput): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = measurementSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  if (parsed.data.measured_on > viewer.today)
    return failure("That day hasn't arrived yet.", { measured_on: "Please choose today or an earlier day" });

  const { data, error } = await (
    id === null
      ? viewer.supabase.from("body_measurements").insert({ ...parsed.data, user_id: viewer.userId })
      : viewer.supabase
          .from("body_measurements")
          .update(parsed.data)
          .eq("id", id)
          .eq("user_id", viewer.userId)
  ).select("id");
  if (error?.code === "23505")
    return failure("There's already a check-in for that day. You can edit it from the list.", {
      measured_on: "Already has a check-in",
    });
  if (error) return databaseFailure(error, "save measurement");
  if (data.length === 0) return failure("That check-in is no longer there.");
  refreshApp();
  return done();
}

export async function deleteMeasurement(id: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { error } = await viewer.supabase
    .from("body_measurements")
    .delete()
    .eq("id", id)
    .eq("user_id", viewer.userId);
  if (error) return databaseFailure(error, "delete measurement");
  refreshApp();
  return done();
}

/* ---- Photos ------------------------------------------------------------- */

async function readImage(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) return failure("Please choose a photo first.");
  if (value.size > MAX_UPLOAD_BYTES) return failure("That photo is too large. Please choose one under 4 MB.");
  const bytes = new Uint8Array(await value.arrayBuffer());
  const type = detectImage(bytes);
  if (!type) return failure("Please choose a JPEG, PNG or WebP photo.");
  return { ok: true as const, bytes, type };
}

const dimension = (form: FormData, name: string) => {
  const value = Number(form.get(name));
  return Number.isInteger(value) && value > 0 && value <= 20000 ? value : null;
};

/** Seconds, as text. Signed links bring their own expiry, so nothing else needs to keep a photo. */
const STORED_CACHE_SECONDS = "0";

/** The first folder is her account id. Storage policies refuse anything else. */
const newPath = (viewer: Viewer, extension: string) => `${viewer.userId}/${crypto.randomUUID()}.${extension}`;

export async function uploadProgressPhoto(form: FormData): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const details = photoSchema.safeParse({
    taken_on: form.get("taken_on"),
    pose: form.get("pose"),
    note: form.get("note"),
  });
  if (!details.success) return invalid(details.error);
  if (details.data.taken_on > viewer.today) return failure("That day hasn't arrived yet.");
  const image = await readImage(form.get("photo"));
  if (!image.ok) return image;

  const path = newPath(viewer, image.type.extension);
  const bucket = viewer.supabase.storage.from(PHOTO_BUCKET);
  const upload = await bucket.upload(path, image.bytes, {
    contentType: image.type.mime,
    cacheControl: STORED_CACHE_SECONDS,
  });
  if (upload.error) {
    console.error("[bloomfit] upload photo", upload.error.message);
    return failure("The photo didn't upload. Please check your connection and try again.");
  }
  const { error } = await viewer.supabase.from("progress_photos").insert({
    ...details.data,
    user_id: viewer.userId,
    storage_path: path,
    mime_type: image.type.mime,
    size_bytes: image.bytes.byteLength,
    width: dimension(form, "width"),
    height: dimension(form, "height"),
  });
  if (error) {
    // Never leave a file behind that the app does not know about.
    await bucket.remove([path]);
    return databaseFailure(error, "save photo");
  }
  refreshApp();
  return done();
}

export async function deleteProgressPhoto(id: string): Promise<ActionResult> {
  const viewer = await requirePrimary();
  if (!uuid.safeParse(id).success) return failure("Please refresh and try again.");
  const { data, error } = await viewer.supabase
    .from("progress_photos")
    .select("storage_path")
    .eq("id", id)
    .eq("user_id", viewer.userId)
    .maybeSingle();
  if (error) return databaseFailure(error, "find photo");
  if (!data) return failure("That photo is already gone.");

  // The file goes first. If that fails she can try again, and nothing is hidden from her.
  const removed = await viewer.supabase.storage.from(PHOTO_BUCKET).remove([data.storage_path]);
  if (removed.error) {
    console.error("[bloomfit] delete photo", removed.error.message);
    return failure("The photo couldn't be deleted. Please try again.");
  }
  const deleted = await viewer.supabase
    .from("progress_photos")
    .delete()
    .eq("id", id)
    .eq("user_id", viewer.userId);
  if (deleted.error) return databaseFailure(deleted.error, "delete photo");
  refreshApp();
  return done();
}

/* ---- Profile photo, for both accounts ----------------------------------- */

export async function uploadAvatar(form: FormData): Promise<ActionResult> {
  const viewer = await requireViewer();
  const image = await readImage(form.get("photo"));
  if (!image.ok) return image;

  const bucket = viewer.supabase.storage.from(AVATAR_BUCKET);
  const path = newPath(viewer, image.type.extension);
  const upload = await bucket.upload(path, image.bytes, {
    contentType: image.type.mime,
    cacheControl: STORED_CACHE_SECONDS,
  });
  if (upload.error) {
    console.error("[bloomfit] upload avatar", upload.error.message);
    return failure("The photo didn't upload. Please check your connection and try again.");
  }
  const { error } = await viewer.supabase
    .from("profiles")
    .update({ avatar_path: path })
    .eq("id", viewer.userId);
  if (error) {
    await bucket.remove([path]);
    return databaseFailure(error, "save avatar");
  }
  if (viewer.profile.avatar_path) await bucket.remove([viewer.profile.avatar_path]);
  refreshApp();
  return done();
}

export async function removeAvatar(): Promise<ActionResult> {
  const viewer = await requireViewer();
  if (!viewer.profile.avatar_path) return done();
  const removed = await viewer.supabase.storage.from(AVATAR_BUCKET).remove([viewer.profile.avatar_path]);
  if (removed.error) return failure("The photo couldn't be removed. Please try again.");
  const { error } = await viewer.supabase
    .from("profiles")
    .update({ avatar_path: null })
    .eq("id", viewer.userId);
  if (error) return databaseFailure(error, "remove avatar");
  refreshApp();
  return done();
}
