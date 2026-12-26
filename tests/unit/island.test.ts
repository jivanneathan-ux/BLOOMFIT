import { describe, expect, it } from "vitest";
import { islandPlotFor } from "@/lib/island";

describe("islandPlotFor", () => {
  it("plants nothing before the first workout", () => {
    expect(islandPlotFor(0)).toBe("empty");
  });

  it("plants a bush for a quiet month", () => {
    expect(islandPlotFor(1)).toBe("bush");
    expect(islandPlotFor(5)).toBe("bush");
  });

  it("grows a tree for a solid month", () => {
    expect(islandPlotFor(6)).toBe("tree");
    expect(islandPlotFor(11)).toBe("tree");
  });

  it("reaches a palm at a dozen workouts", () => {
    expect(islandPlotFor(12)).toBe("palm");
    expect(islandPlotFor(20)).toBe("palm");
  });
});
