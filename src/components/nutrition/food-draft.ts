import type { DiaryEntry, Food, PlannedMeal } from "@/lib/data/nutrition";
import type { Macros } from "@/lib/nutrition";

/** Text while typing. Numbers are only read when the form is saved. */
export interface FoodDraft {
  name: string;
  serving_label: string;
  calories: string;
  protein_g: string;
  carbs_g: string;
  fat_g: string;
  price_rm: string;
  is_approximate: boolean;
}

export const EMPTY_DRAFT: FoodDraft = {
  name: "",
  serving_label: "1 serving",
  calories: "",
  protein_g: "",
  carbs_g: "",
  fat_g: "",
  price_rm: "",
  is_approximate: true,
};

type Source = Pick<
  Food,
  "name" | "serving_label" | "calories" | "protein_g" | "carbs_g" | "fat_g" | "price_rm" | "is_approximate"
>;

export const draftFrom = (item: Source | DiaryEntry | PlannedMeal): FoodDraft => ({
  name: item.name,
  serving_label: item.serving_label,
  calories: String(item.calories),
  protein_g: String(item.protein_g),
  carbs_g: String(item.carbs_g),
  fat_g: String(item.fat_g),
  price_rm: item.price_rm === null ? "" : String(item.price_rm),
  is_approximate: item.is_approximate,
});

export const readNumber = (text: string) => {
  const value = Number(text.trim().replace(",", "."));
  return Number.isFinite(value) ? value : 0;
};

export const macrosOf = (draft: FoodDraft): Macros => ({
  calories: readNumber(draft.calories),
  protein_g: readNumber(draft.protein_g),
  carbs_g: readNumber(draft.carbs_g),
  fat_g: readNumber(draft.fat_g),
});

/** Empty macros mean "I don't know", which is stored as zero and stays marked as approximate. */
export const submitted = (draft: FoodDraft) => ({
  ...draft,
  calories: draft.calories.trim() || "0",
  protein_g: draft.protein_g.trim() || "0",
  carbs_g: draft.carbs_g.trim() || "0",
  fat_g: draft.fat_g.trim() || "0",
});
