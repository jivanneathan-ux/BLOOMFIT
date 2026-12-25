import { describe, expect, it } from "vitest";
import {
  balance,
  calorieMessage,
  caloriesFromMacros,
  formatRinggit,
  grabFoodSearchUrl,
  loggedAverages,
  macroMismatch,
  scaleMacros,
  shoppingList,
  summariseBudget,
  sumMacros,
} from "@/lib/nutrition";

const meal = { calories: 520, protein_g: 42, carbs_g: 58, fat_g: 13 };

describe("macro arithmetic", () => {
  it("adds without floating point noise", () => {
    expect(
      sumMacros([
        { ...meal, protein_g: 0.1 },
        { ...meal, protein_g: 0.2 },
      ]).protein_g,
    ).toBe(0.3);
  });
  it("scales by servings", () => {
    expect(scaleMacros(meal, 1.5)).toEqual({ calories: 780, protein_g: 63, carbs_g: 87, fat_g: 19.5 });
  });
  it("never reports a negative remainder", () => {
    expect(balance(1800, 1650)).toEqual({ remaining: 0, over: 150 });
    expect(balance(1000, 1650)).toEqual({ remaining: 650, over: 0 });
  });
});

describe("macro mismatch hint", () => {
  it("stays quiet for realistic labels", () => {
    expect(caloriesFromMacros(meal)).toBe(517);
    expect(macroMismatch(meal)).toBeNull();
  });
  it("points out an obvious typo", () => {
    expect(macroMismatch({ ...meal, calories: 52 })).toBe(517);
  });
  it("does not nag when only calories are known", () => {
    expect(macroMismatch({ calories: 400, protein_g: 0, carbs_g: 0, fat_g: 0 })).toBeNull();
  });
});

describe("weekly averages", () => {
  it("ignores days without entries instead of counting them as zero", () => {
    const empty = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, food_entries: 0 };
    const result = loggedAverages([
      { calories: 1600, protein_g: 100, carbs_g: 170, fat_g: 50, food_entries: 3 },
      empty,
      { calories: 1700, protein_g: 120, carbs_g: 180, fat_g: 60, food_entries: 4 },
    ]);
    expect(result).toMatchObject({ days: 2, calories: 1650, protein_g: 110 });
    expect(loggedAverages([empty]).days).toBe(0);
  });
});

describe("the words we use about food", () => {
  it("never shames, whatever the number", () => {
    const shame = /bad|fail|guilt|cheat|too much|over(ate|eating)|burn|punish|must|should/i;
    for (const eaten of [0, 200, 900, 1500, 1649, 1650, 1700, 1900, 2600, 5000]) {
      expect(calorieMessage(eaten, 1650)).not.toMatch(shame);
    }
  });
});

describe("budget", () => {
  const dates = ["2026-12-21", "2026-12-22"];
  it("adds up days and flags only what goes over", () => {
    const result = summariseBudget(
      [
        { planned_on: "2026-12-21", meal_type: "breakfast", price_rm: 17 },
        { planned_on: "2026-12-21", meal_type: "lunch", price_rm: 30 },
        { planned_on: "2026-12-21", meal_type: "dinner", price_rm: 35.5 },
        { planned_on: "2026-12-22", meal_type: "lunch", price_rm: 20 },
      ],
      dates,
      { daily: 77, weekly: 539 },
    );
    expect(result.days).toEqual([
      { date: "2026-12-21", spent: 82.5, over: 5.5 },
      { date: "2026-12-22", spent: 20, over: 0 },
    ]);
    expect(result).toMatchObject({ total: 102.5, remaining: 436.5, over: 0 });
  });
  it("formats ringgit without trailing zeros", () => {
    expect([formatRinggit(17), formatRinggit(17.5), formatRinggit(1539)]).toEqual([
      "RM17",
      "RM17.50",
      "RM1,539",
    ]);
  });
});

describe("shopping list", () => {
  const planned = [
    {
      name: "Nasi lemak",
      serving_label: "1 pack",
      planned_on: "2026-12-22",
      meal_type: "breakfast" as const,
      price_rm: 8,
    },
    {
      name: "nasi lemak",
      serving_label: "1 pack",
      planned_on: "2026-12-24",
      meal_type: "breakfast" as const,
      price_rm: 8,
    },
    {
      name: "Chicken rice",
      serving_label: "1 plate",
      planned_on: "2026-12-22",
      meal_type: "lunch" as const,
      price_rm: 10.5,
    },
  ];
  it("groups repeats into one line with a count and both days", () => {
    const items = shoppingList(planned);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({
      name: "Nasi lemak",
      count: 2,
      days: ["2026-12-22", "2026-12-24"],
      totalPrice: 16,
    });
    expect(items[1]).toMatchObject({ name: "Chicken rice", count: 1, totalPrice: 10.5 });
  });
  it("is empty for an empty week", () => {
    expect(shoppingList([])).toEqual([]);
  });
});

describe("GrabFood shortcut", () => {
  it("escapes whatever is typed", () => {
    expect(grabFoodSearchUrl("  chicken & rice ")).toBe(
      "https://food.grab.com/my/en/restaurants?search=chicken%20%26%20rice",
    );
  });
});
