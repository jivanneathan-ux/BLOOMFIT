import type { GrowthStage } from "./rewards";

export interface FlowerPose {
  /** Stem height as a fraction of full growth. */
  stem: number;
  /** Flower head size as a fraction of full bloom. */
  head: number;
  /** Leaves as a fraction of full size. */
  leaf: number;
  /** Petals opening, 0 tight bud to 1 fully open. */
  open: number;
}

const STAGE_ORDER: GrowthStage[] = ["seed", "sprout", "plant", "bud", "bloom"];

const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

function along(values: number[], stage: GrowthStage, progress01: number) {
  const index = Math.max(0, STAGE_ORDER.indexOf(stage));
  if (index >= values.length - 1) return values[values.length - 1];
  const amount = Math.min(1, Math.max(0, progress01));
  if (amount <= 0) return values[index];
  if (amount >= 1) return values[index + 1];
  return lerp(values[index], values[index + 1], amount);
}

/**
 * How grown the 3D flower looks for a stage and the progress through it.
 * The stem and leaves arrive first; the head stays a tight bud until the
 * bud stage, then opens as she approaches bloom and finishes there.
 */
export function flowerPose(stage: GrowthStage, progress01: number): FlowerPose {
  const progress = Math.min(1, Math.max(0, progress01));
  const index = Math.max(0, STAGE_ORDER.indexOf(stage));
  const openBase = along([0, 0, 0.1, 0.38, 0.82], stage, progress);
  return {
    stem: along([0.16, 0.42, 0.7, 0.9, 1], stage, progress),
    head: along([0, 0.3, 0.52, 0.78, 1], stage, progress),
    leaf: along([0, 0.45, 0.75, 0.92, 1], stage, progress),
    open: index >= STAGE_ORDER.length - 1 ? Math.min(1, openBase + 0.18 * progress) : openBase,
  };
}
