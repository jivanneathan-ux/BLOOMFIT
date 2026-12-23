import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { dateInZone, minutesInZone, type IsoDate } from "@/lib/dates";
import { isSupabaseConfigured } from "@/lib/env";
import { SESSION_UNKNOWN_HEADER } from "@/lib/supabase/cookies";
import { createClient, type ServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export type Profile = Tables<"profiles">;

export interface Viewer {
  supabase: ServerClient;
  userId: string;
  email: string | null;
  profile: Profile;
  /** Today's date where she is, not where the server is. */
  today: IsoDate;
  /** Minutes since midnight, on her clock. */
  minutes: number;
}

/** The signed-in person, or null. Verified once per request. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  // Who is asking is only known per request, so nothing below may ever run while prerendering.
  await io();
  if (!isSupabaseConfigured) return null;
  // Out of reach is not signed out, so this ends on the error page and not on the sign-in page.
  if ((await headers()).has(SESSION_UNKNOWN_HEADER)) throw new Error("Could not check the session in time");
  const supabase = await createClient();
  const { data, error: sessionError } = await supabase.auth.getClaims();
  if (isAuthRetryableFetchError(sessionError))
    throw new Error(`Could not check the session: ${sessionError.message}`);
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", claims.sub)
    .maybeSingle();
  if (error) throw new Error(`Could not load the profile: ${error.message}`);
  // A valid session without a profile means the account was deleted.
  if (!profile) redirect("/auth/signed-out");

  const now = new Date();
  return {
    supabase,
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    profile,
    today: dateInZone(profile.timezone, now),
    minutes: minutesInZone(profile.timezone, now),
  };
});

/**
 * For the small parts around a page, such as her name in the menu. They stay empty when
 * something fails, and the page itself explains it or sends her on.
 */
export const getViewerQuietly = () => getViewer().catch(() => null);

export async function requireViewer(): Promise<Viewer> {
  const viewer = await getViewer();
  if (!viewer) redirect("/login");
  return viewer;
}

/** For every page that belongs to her. The supporter is sent to his own space. */
export async function requirePrimary(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (viewer.profile.role !== "primary") redirect("/supporter");
  return viewer;
}

export async function requireSupporter(): Promise<Viewer> {
  const viewer = await requireViewer();
  if (viewer.profile.role !== "supporter") redirect("/home");
  return viewer;
}
