import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Viewer } from "@/lib/auth/viewer";
import type { Badge } from "@/lib/rewards";
import { fieldErrors } from "@/lib/validation/common";
import type { ActionResult } from "./result";

export const success = <T>(data: T, earned: Badge[] = []): ActionResult<T> => ({ ok: true, data, earned });
export const done = (earned: Badge[] = []): ActionResult => success(null, earned);

export const failure = (message: string, fields?: Record<string, string>) => ({
  ok: false as const,
  message,
  fields,
});

export function invalid(error: z.ZodError) {
  const fields = fieldErrors(error);
  return failure(fields.form ?? Object.values(fields)[0] ?? "Please check the form", fields);
}

interface DatabaseError {
  message: string;
  code?: string;
}

/** Logs the real reason on the server and tells her something useful instead. */
export function databaseFailure(error: DatabaseError, what: string) {
  console.error(`[bloomfit] ${what}`, { code: error.code, message: error.message });
  if (error.code === "42501" || error.code === "PGRST301")
    return failure("You don't have permission to do that. Try signing in again.");
  if (error.code === "23505") return failure("That already exists.");
  if (error.code === "23514" || error.code === "22P02")
    return failure("One of those values isn't possible. Please check them.");
  return { ...failure("That didn't save. Please check your connection and try again."), temporary: true };
}

/**
 * Every screen shows live data, so after a change the whole app is refreshed. The page
 * she is on comes back with the same response, and prefetched pages are dropped.
 */
export const refreshApp = () => revalidatePath("/", "layout");

const rewardsSchema = z.object({
  earned: z.array(
    z.object({
      badge_key: z.string(),
      period: z.enum(["week", "month", "lifetime"]),
      period_start: z.string(),
    }),
  ),
});

/** Checks for new badges. A problem here must never undo what she just saved. */
export async function collectRewards(viewer: Viewer): Promise<Badge[]> {
  const { data, error } = await viewer.supabase.rpc("refresh_rewards");
  if (error) {
    console.error("[bloomfit] refresh_rewards", error.message);
    return [];
  }
  const parsed = rewardsSchema.safeParse(data);
  return parsed.success ? parsed.data.earned : [];
}

export async function finishAction(viewer: Viewer): Promise<ActionResult> {
  const earned = await collectRewards(viewer);
  refreshApp();
  return done(earned);
}
