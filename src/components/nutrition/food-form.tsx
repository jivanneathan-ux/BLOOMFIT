"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Field, Input, Select } from "@/components/ui/field";
import { SwitchRow } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { deleteFood, saveFood } from "@/lib/actions/nutrition";
import type { Food } from "@/lib/data/nutrition";
import { MEAL_LABELS, MEAL_SLOTS, type MealSlot } from "@/lib/nutrition";
import { EMPTY_DRAFT, draftFrom, submitted } from "./food-draft";
import { MacroFields } from "./macro-fields";

export function FoodForm({
  food,
  name = "",
  onDone,
}: {
  food: Food | null;
  name?: string;
  onDone: () => void;
}) {
  const [draft, setDraft] = useState(() => (food ? draftFrom(food) : { ...EMPTY_DRAFT, name }));
  const [category, setCategory] = useState(food?.category ?? "Meal");
  const [slot, setSlot] = useState<MealSlot | "">(food?.meal_type ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const change = (values: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...values }));

  const save = () =>
    run(() => saveFood(food?.id ?? null, { ...submitted(draft), category, meal_type: slot || null }), {
      success: food ? "Changes saved" : "Saved to your foods",
      onSuccess: onDone,
      onError: (_, fields) => {
        setErrors(fields ?? {});
        return Boolean(fields && Object.keys(fields).length > 0);
      },
    });

  const remove = async () => {
    if (!food) return;
    const sure = await confirm({
      title: `Delete ${food.name}?`,
      description: "It leaves your saved foods. Your diary and meal plan keep what you already added.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (sure) run(() => deleteFood(food.id), { success: "Deleted", onSuccess: onDone });
  };

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <Field label="Name" error={errors.name}>
        <Input
          value={draft.name}
          maxLength={120}
          placeholder="Chicken rice"
          onChange={(event) => change({ name: event.target.value })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Category" error={errors.category}>
          <Input
            value={category}
            maxLength={40}
            placeholder="Rice bowl"
            onChange={(event) => setCategory(event.target.value)}
          />
        </Field>
        <Field label="Usually for">
          <Select value={slot} onChange={(event) => setSlot(event.target.value as MealSlot | "")}>
            <option value="">Any time</option>
            {MEAL_SLOTS.map((value) => (
              <option key={value} value={value}>
                {MEAL_LABELS[value]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="One serving is" error={errors.serving_label}>
          <Input
            value={draft.serving_label}
            maxLength={60}
            onChange={(event) => change({ serving_label: event.target.value })}
          />
        </Field>
        <Field label="Price" suffix="RM" optional error={errors.price_rm}>
          <Input
            inputMode="decimal"
            value={draft.price_rm}
            onChange={(event) => change({ price_rm: event.target.value })}
          />
        </Field>
      </div>
      <MacroFields draft={draft} onChange={change} errors={errors} />
      <SwitchRow
        label="These are estimates"
        description="Turn this off when you copied them from a label"
        checked={draft.is_approximate}
        onCheckedChange={(checked) => change({ is_approximate: checked })}
        className="py-0"
      />
      <div className="flex gap-2">
        {food ? (
          <Button
            variant="outline"
            size="icon"
            className="size-13"
            aria-label="Delete food"
            onClick={remove}
            disabled={pending}
          >
            <Trash2 className="text-destructive" aria-hidden />
          </Button>
        ) : null}
        <Button type="submit" size="lg" className="flex-1" pending={pending}>
          {food ? "Save changes" : "Save food"}
        </Button>
      </div>
    </form>
  );
}
