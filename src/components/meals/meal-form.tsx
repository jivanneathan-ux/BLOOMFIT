"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/field";
import { PillGroup } from "@/components/ui/segmented";
import { SwitchRow } from "@/components/ui/switch";
import { EMPTY_DRAFT, draftFrom, submitted } from "@/components/nutrition/food-draft";
import { MacroFields } from "@/components/nutrition/macro-fields";
import { useAction } from "@/hooks/use-action";
import { savePlannedMeal } from "@/lib/actions/nutrition";
import type { PlannedMeal } from "@/lib/data/nutrition";
import { formatDate, type IsoDate } from "@/lib/dates";
import { MEAL_LABELS, MEAL_SLOTS, type MealSlot } from "@/lib/nutrition";

/** Writes a planned meal by hand, or changes one. With `replaceId` it takes that meal's place. */
export function MealForm({
  meal,
  replaceId = null,
  name = "",
  slot,
  date,
  dates,
  onDone,
}: {
  meal: PlannedMeal | null;
  replaceId?: string | null;
  name?: string;
  slot: MealSlot;
  date: IsoDate;
  dates: IsoDate[];
  onDone: (date: IsoDate) => void;
}) {
  const [draft, setDraft] = useState(() => (meal ? draftFrom(meal) : { ...EMPTY_DRAFT, name }));
  const [category, setCategory] = useState(meal?.category ?? "Meal");
  const [type, setType] = useState<MealSlot>(slot);
  const [day, setDay] = useState(date);
  const [note, setNote] = useState(meal?.note ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  const change = (values: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...values }));

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        run(
          () =>
            savePlannedMeal(meal?.id ?? replaceId, {
              ...submitted(draft),
              price_rm: draft.price_rm.trim() || "0",
              category,
              meal_type: type,
              planned_on: day,
              note,
              saved_food_id: meal?.saved_food_id,
            }),
          {
            success: meal ? "Changes saved" : `Planned for ${formatDate(day, "weekday")}`,
            onSuccess: () => onDone(day),
            onError: (_, fields) => {
              setErrors(fields ?? {});
              return Boolean(fields && Object.keys(fields).length > 0);
            },
          },
        );
      }}
    >
      <Field label="Meal" error={errors.name}>
        <Input
          value={draft.name}
          maxLength={120}
          placeholder="Salmon rice bowl"
          onChange={(event) => change({ name: event.target.value })}
        />
      </Field>
      <div className="grid gap-1.5">
        <Label asChild>
          <span>When</span>
        </Label>
        <PillGroup
          label="When"
          value={type}
          onChange={setType}
          options={MEAL_SLOTS.map((value) => ({ value, label: MEAL_LABELS[value] }))}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Day">
          <Select value={day} onChange={(event) => setDay(event.target.value)}>
            {dates.map((value) => (
              <option key={value} value={value}>
                {formatDate(value, "medium")}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Price" suffix="RM" error={errors.price_rm}>
          <Input
            inputMode="decimal"
            value={draft.price_rm}
            placeholder="0"
            onChange={(event) => change({ price_rm: event.target.value })}
          />
        </Field>
        <Field label="Category" error={errors.category}>
          <Input value={category} maxLength={40} onChange={(event) => setCategory(event.target.value)} />
        </Field>
        <Field label="One serving is" error={errors.serving_label}>
          <Input
            value={draft.serving_label}
            maxLength={60}
            onChange={(event) => change({ serving_label: event.target.value })}
          />
        </Field>
      </div>
      <MacroFields draft={draft} onChange={change} errors={errors} />
      <SwitchRow
        label="These are estimates"
        checked={draft.is_approximate}
        onCheckedChange={(checked) => change({ is_approximate: checked })}
        className="py-0"
      />
      <Field label="Note" optional error={errors.note}>
        <Textarea
          value={note}
          maxLength={500}
          className="min-h-12"
          placeholder="Sauce on the side"
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      <Button type="submit" size="lg" pending={pending}>
        {meal ? "Save changes" : "Add to plan"}
      </Button>
    </form>
  );
}
