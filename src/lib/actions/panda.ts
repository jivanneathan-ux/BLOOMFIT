"use server";

import { z } from "zod";
import { requirePrimary } from "@/lib/auth/viewer";
import { GLASSES_KEYS, HAT_KEYS, OUTFIT_KEYS, PROP_KEYS } from "@/lib/panda-look";
import type { ActionResult } from "./result";
import { databaseFailure, done, invalid, refreshApp } from "./support";

const pandaLookSchema = z.object({
  hat: z.enum(HAT_KEYS),
  glasses: z.enum(GLASSES_KEYS),
  outfit: z.enum(OUTFIT_KEYS),
  prop: z.enum(PROP_KEYS),
});

/** Saves the outfit she picked for Pinky in the dressing room. */
export async function savePandaLook(input: unknown): Promise<ActionResult> {
  const viewer = await requirePrimary();
  const parsed = pandaLookSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const { hat, glasses, outfit, prop } = parsed.data;
  const { error } = await viewer.supabase
    .from("profiles")
    .update({ panda_hat: hat, panda_glasses: glasses, panda_outfit: outfit, panda_prop: prop })
    .eq("id", viewer.userId);
  if (error) return databaseFailure(error, "save Pinky's outfit");
  refreshApp();
  return done();
}
