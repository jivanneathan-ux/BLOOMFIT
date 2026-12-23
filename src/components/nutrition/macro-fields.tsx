"use client";

import { Field, Input } from "@/components/ui/field";
import { macroMismatch } from "@/lib/nutrition";
import { wholeNumber } from "@/lib/utils";
import { macrosOf, type FoodDraft } from "./food-draft";

const FIELDS = [
  { key: "calories", label: "Calories", suffix: "kcal" },
  { key: "protein_g", label: "Protein", suffix: "g" },
  { key: "carbs_g", label: "Carbs", suffix: "g" },
  { key: "fat_g", label: "Fat", suffix: "g" },
] as const;

export function MacroFields({
  draft,
  onChange,
  errors,
}: {
  draft: FoodDraft;
  onChange: (change: Partial<FoodDraft>) => void;
  errors: Record<string, string>;
}) {
  const estimate = macroMismatch(macrosOf(draft));
  return (
    <div>
      <div className="grid grid-cols-2 gap-3">
        {FIELDS.map(({ key, label, suffix }) => (
          <Field key={key} label={label} suffix={suffix} error={errors[key]}>
            <Input
              inputMode="decimal"
              autoComplete="off"
              value={draft[key]}
              placeholder="0"
              onChange={(event) => onChange({ [key]: event.target.value })}
            />
          </Field>
        ))}
      </div>
      {estimate !== null ? (
        <p className="mt-2 text-[0.8125rem] text-muted-foreground">
          These macros add up to about {wholeNumber(estimate)}&nbsp;kcal. Labels can differ, so keep whichever
          you trust.
        </p>
      ) : null}
    </div>
  );
}

export const MacroLine = ({
  calories,
  protein_g,
  carbs_g,
  fat_g,
}: {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}) => (
  <span className="tabular-nums">
    {wholeNumber(calories)}&nbsp;kcal, P&nbsp;{wholeNumber(protein_g)}, C&nbsp;{wholeNumber(carbs_g)}, F&nbsp;
    {wholeNumber(fat_g)}
  </span>
);
