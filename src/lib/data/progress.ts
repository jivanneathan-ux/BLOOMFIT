import "server-only";
import type { Viewer } from "@/lib/auth/viewer";
import type { IsoDate } from "@/lib/dates";
import type { Measurement } from "@/lib/progress";
import type { Tables } from "@/lib/supabase/database.types";
import { rows } from "./query";

export const PHOTO_BUCKET = "progress-photos";
export const AVATAR_BUCKET = "profile-photos";
/** Long enough to look at a page, short enough that a copied link soon stops working. */
const SIGNED_URL_SECONDS = 60 * 10;

/** Newest first. */
export async function getMeasurements(viewer: Viewer): Promise<Measurement[]> {
  return rows(
    viewer.supabase
      .from("body_measurements")
      .select("id, measured_on, weight_kg, waist_cm, hips_cm, thigh_cm, context, note")
      .eq("user_id", viewer.userId)
      .order("measured_on", { ascending: false })
      .limit(1000),
    "your measurements",
  );
}

export interface ProgressPhoto {
  id: string;
  taken_on: IsoDate;
  pose: Tables<"progress_photos">["pose"];
  note: string | null;
  width: number | null;
  height: number | null;
  url: string | null;
}

export async function getPhotos(viewer: Viewer, limit = 200): Promise<ProgressPhoto[]> {
  const photos = await rows(
    viewer.supabase
      .from("progress_photos")
      .select("id, taken_on, pose, note, width, height, storage_path")
      .eq("user_id", viewer.userId)
      .order("taken_on", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit),
    "your photos",
  );
  if (photos.length === 0) return [];

  const { data: signed } = await viewer.supabase.storage.from(PHOTO_BUCKET).createSignedUrls(
    photos.map((photo) => photo.storage_path),
    SIGNED_URL_SECONDS,
  );
  const urls = new Map((signed ?? []).map((item) => [item.path, item.error ? null : item.signedUrl]));
  return photos.map(({ storage_path, ...photo }) => ({ ...photo, url: urls.get(storage_path) ?? null }));
}

export async function getAvatarUrl(viewer: Viewer): Promise<string | null> {
  const path = viewer.profile.avatar_path;
  if (!path) return null;
  const { data } = await viewer.supabase.storage
    .from(AVATAR_BUCKET)
    .createSignedUrl(path, SIGNED_URL_SECONDS);
  return data?.signedUrl ?? null;
}
