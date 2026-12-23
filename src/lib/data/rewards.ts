import "server-only";
import { cache } from "react";
import type { Viewer } from "@/lib/auth/viewer";
import { dateInZone, startOfMonth } from "@/lib/dates";
import type { Growth, GrowthStage } from "@/lib/rewards";
import type { Tables } from "@/lib/supabase/database.types";
import { rows } from "./query";

export type EarnedBadge = Pick<
  Tables<"achievements">,
  "id" | "badge_key" | "period" | "period_start" | "earned_at"
>;

/** Mirrors private.stage_starts_at() in the database. */
const STAGE_STARTS: Record<GrowthStage, number> = { seed: 0, sprout: 15, plant: 90, bud: 210, bloom: 360 };
const ORDER: GrowthStage[] = ["seed", "sprout", "plant", "bud", "bloom"];

export const growthFrom = (points: number, stage: GrowthStage): Growth => {
  const next = ORDER[ORDER.indexOf(stage) + 1];
  return { points, stage, stage_from: STAGE_STARTS[stage], next_at: next ? STAGE_STARTS[next] : null };
};

export const getGarden = cache(async (viewer: Viewer, months = 12) => {
  const data = await rows(viewer.supabase.rpc("garden", { p_months: months }), "your garden");
  const current = data.find((month) => month.month === startOfMonth(viewer.today));
  return {
    months: data,
    current: {
      month: startOfMonth(viewer.today),
      workouts: current?.workouts ?? 0,
      active_days: current?.active_days ?? 0,
      ...growthFrom(current?.points ?? 0, current?.stage ?? "seed"),
    },
  };
});
export type GardenMonth = Awaited<ReturnType<typeof getGarden>>["months"][number];

/** Newest first. A badge that is earned only once belongs to the day she earned it. */
export async function getBadges(viewer: Viewer, limit = 200): Promise<EarnedBadge[]> {
  const badges = await rows(
    viewer.supabase
      .from("achievements")
      .select("id, badge_key, period, period_start, earned_at")
      .eq("user_id", viewer.userId)
      .order("earned_at", { ascending: false })
      .limit(limit),
    "your badges",
  );
  return badges.map((badge) =>
    badge.period === "lifetime"
      ? { ...badge, period_start: dateInZone(viewer.profile.timezone, new Date(badge.earned_at)) }
      : badge,
  );
}
