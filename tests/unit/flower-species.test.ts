import { describe, expect, it } from "vitest";
import {
  MONTH_FLOWERS,
  TULIP_FLOWER,
  flowerForMonthKey,
  flowerForMonthNumber,
  monthFlower,
} from "@/lib/flower";

const EXPECTED: [number, string, string][] = [
  [1, "snowdrop", "Snowdrop"],
  [2, "rose", "Rose"],
  [3, "dandelion", "Dandelion"],
  [4, "orchid", "Orchid"],
  [5, "lily", "Lily"],
  [6, "sunflower", "Sunflower"],
  [7, "daisy", "Daisy"],
  [8, "lavender", "Lavender"],
  [9, "peony", "Peony"],
  [10, "marigold", "Marigold"],
  [11, "chrysanthemum", "Chrysanthemum"],
  [12, "tulip", "Tulip"],
];

describe("monthly flower species", () => {
  it("gives every month its own species, with December a tulip", () => {
    expect(MONTH_FLOWERS).toHaveLength(12);
    for (const [month, key, name] of EXPECTED) {
      const flower = flowerForMonthNumber(month);
      expect(flower.key).toBe(key);
      expect(flower.name).toBe(name);
    }
    expect(new Set(MONTH_FLOWERS.map((f) => f.key)).size).toBe(12);
  });

  it("reads YYYY-MM and full date month keys", () => {
    expect(flowerForMonthKey("2026-12").key).toBe("tulip");
    expect(flowerForMonthKey("2026-12-01").key).toBe("tulip");
    expect(flowerForMonthKey("2026-06-15").key).toBe("sunflower");
    expect(flowerForMonthKey("2027-02-14").key).toBe("rose");
  });

  it("falls back to a tulip for unknown months", () => {
    expect(flowerForMonthNumber(13)).toBe(TULIP_FLOWER);
    expect(flowerForMonthNumber(0)).toBe(TULIP_FLOWER);
    expect(flowerForMonthKey("not-a-month")).toBe(TULIP_FLOWER);
    expect(flowerForMonthKey("")).toBe(TULIP_FLOWER);
  });

  it("finds species by key and defaults to the tulip", () => {
    expect(monthFlower("orchid").name).toBe("Orchid");
    expect(monthFlower("tulip")).toBe(TULIP_FLOWER);
  });

  it("keeps December's tulip looking like the flower she already knows", () => {
    expect(TULIP_FLOWER.outerCount).toBe(8);
    expect(TULIP_FLOWER.innerCount).toBe(5);
    expect(TULIP_FLOWER.petal).toEqual(["#efaac6", "#f8c8da"]);
    expect(TULIP_FLOWER.tiltClosed).toBeCloseTo(0.16);
    expect(TULIP_FLOWER.tiltOpen).toBeCloseTo(1.3);
  });

  it("gives every species a note, colours and sane petal geometry", () => {
    for (const flower of MONTH_FLOWERS) {
      expect(flower.note.length).toBeGreaterThan(10);
      expect(flower.petal[0]).toMatch(/^#[0-9a-f]{6}$/);
      expect(flower.petal[1]).toMatch(/^#[0-9a-f]{6}$/);
      expect(flower.centre).toMatch(/^#[0-9a-f]{6}$/);
      expect(flower.petalWidth).toBeGreaterThan(0);
      expect(flower.petalLength).toBeGreaterThan(0);
      expect(flower.tiltOpen).toBeGreaterThan(flower.tiltClosed);
    }
    expect(monthFlower("sunflower").centreKind).toBe("disc");
    expect(monthFlower("lavender").centreKind).toBe("spike");
    expect(monthFlower("lily").centreKind).toBe("stamens");
  });
});
