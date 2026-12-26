import { describe, expect, it } from "vitest";
import { flowerPose } from "@/lib/flower";

describe("flower pose", () => {
  it("starts as a seed with barely a stem and no head", () => {
    const pose = flowerPose("seed", 0);
    expect(pose.stem).toBeLessThan(0.25);
    expect(pose.head).toBe(0);
    expect(pose.open).toBe(0);
    expect(pose.leaf).toBe(0);
  });

  it("keeps the bud closed through sprout and plant", () => {
    expect(flowerPose("sprout", 1).open).toBeLessThanOrEqual(0.1);
    expect(flowerPose("plant", 0).open).toBeLessThanOrEqual(0.1);
    expect(flowerPose("plant", 1).open).toBeCloseTo(0.38, 1);
  });

  it("opens through bud and finishes fully open at bloom", () => {
    expect(flowerPose("bud", 0).open).toBeCloseTo(0.38, 1);
    expect(flowerPose("bloom", 0).open).toBeGreaterThanOrEqual(0.8);
    expect(flowerPose("bloom", 1).open).toBe(1);
  });

  it("grows monotonically stage by stage", () => {
    const stages = ["seed", "sprout", "plant", "bud", "bloom"] as const;
    let previous = flowerPose("seed", 0);
    for (const stage of stages) {
      for (const progress of [0, 0.5, 1]) {
        const pose = flowerPose(stage, progress);
        expect(pose.stem).toBeGreaterThanOrEqual(previous.stem);
        expect(pose.head).toBeGreaterThanOrEqual(previous.head);
        expect(pose.open).toBeGreaterThanOrEqual(previous.open);
        previous = pose;
      }
    }
    expect(previous).toEqual({ stem: 1, head: 1, leaf: 1, open: 1 });
  });

  it("clamps out-of-range progress", () => {
    expect(flowerPose("plant", 2).stem).toBe(flowerPose("plant", 1).stem);
    expect(flowerPose("plant", -1).stem).toBe(flowerPose("plant", 0).stem);
  });
});
