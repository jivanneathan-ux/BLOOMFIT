"use client";

import { useState } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { MealArt } from "@/components/illustrations/meal-art";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Field, Input, Textarea } from "@/components/ui/field";
import { PillGroup } from "@/components/ui/segmented";
import { SwitchRow } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { addDiaryEntry, deleteDiaryEntry, updateDiaryEntry } from "@/lib/actions/nutrition";
import type { DiaryEntry, Food } from "@/lib/data/nutrition";
import type { IsoDate } from "@/lib/dates";
import { MEAL_LABELS, MEAL_SLOTS, scaleMacros, type MealSlot } from "@/lib/nutrition";
import { cn, wholeNumber } from "@/lib/utils";
import { EMPTY_DRAFT, draftFrom, macrosOf, readNumber, submitted } from "./food-draft";
import { MacroFields } from "./macro-fields";
import { ServingsStepper } from "./servings-stepper";

export type EntrySource =
  { type: "food"; food: Food } | { type: "new"; name: string } | { type: "edit"; entry: DiaryEntry };

/** One form for adding a saved food, writing down something new and correcting an entry. */
export function EntryForm({
  source,
  slot,
  date,
  onDone,
}: {
  source: EntrySource;
  slot: MealSlot;
  date: IsoDate;
  onDone: () => void;
}) {
  const editing = source.type === "edit" ? source.entry : null;
  const [draft, setDraft] = useState(() =>
    source.type === "food"
      ? draftFrom(source.food)
      : editing
        ? draftFrom(editing)
        : { ...EMPTY_DRAFT, name: source.type === "new" ? source.name : "" },
  );
  const [servings, setServings] = useState(editing ? String(editing.servings) : "1");
  const [meal, setMeal] = useState<MealSlot>(editing?.meal_type ?? slot);
  const [note, setNote] = useState(editing?.note ?? "");
  const [saveFood, setSaveFood] = useState(true);
  const [showValues, setShowValues] = useState(source.type === "new");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  const confirm = useConfirm();

  const change = (values: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...values }));
  const total = scaleMacros(macrosOf(draft), readNumber(servings));
  const picture = source.type === "food" ? source.food.image_key : (editing?.image_key ?? null);

  const save = () => {
    const input = {
      ...submitted(draft),
      servings,
      meal_type: meal,
      note,
      logged_on: date,
      saved_food_id: source.type === "food" ? source.food.id : undefined,
    };
    run(
      () =>
        editing
          ? updateDiaryEntry(editing.id, input)
          : addDiaryEntry(input, { saveFood: source.type === "new" && saveFood }),
      {
        success: editing ? "Changes saved" : `Added to ${MEAL_LABELS[meal].toLowerCase()}`,
        onSuccess: onDone,
        onError: (_, fields) => {
          setErrors(fields ?? {});
          if (fields && Object.keys(fields).some((key) => key !== "servings" && key !== "note"))
            setShowValues(true);
          return Boolean(fields && Object.keys(fields).length > 0);
        },
      },
    );
  };

  const remove = async () => {
    if (!editing) return;
    const sure = await confirm({
      title: "Remove this entry?",
      description: `${editing.name} will be taken out of your diary.`,
      confirmLabel: "Remove",
      danger: true,
    });
    if (sure) run(() => deleteDiaryEntry(editing.id), { success: "Removed", onSuccess: onDone });
  };

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      {source.type === "new" ? (
        <Field label="What did you have?" error={errors.name}>
          <Input
            value={draft.name}
            maxLength={120}
            placeholder="Chicken rice"
            onChange={(event) => change({ name: event.target.value })}
          />
        </Field>
      ) : (
        <div className="flex items-center gap-4">
          <MealArt imageKey={picture} className="size-20 rounded-2xl" sizes="80px" />
          <div className="min-w-0">
            <p className="text-lg leading-tight font-semibold">{draft.name}</p>
            <p className="text-sm text-muted-foreground">
              {draft.is_approximate ? "Estimated values" : "Your own values"} for {draft.serving_label}
            </p>
          </div>
        </div>
      )}

      <PillGroup
        label="Meal"
        value={meal}
        onChange={setMeal}
        options={MEAL_SLOTS.map((value) => ({ value, label: MEAL_LABELS[value] }))}
      />
      <ServingsStepper
        value={servings}
        onChange={setServings}
        label={draft.serving_label}
        error={errors.servings}
      />

      <div className="grid grid-cols-4 rounded-2xl bg-muted py-3 text-center" aria-live="polite">
        {(
          [
            ["kcal", total.calories],
            ["protein", total.protein_g],
            ["carbs", total.carbs_g],
            ["fat", total.fat_g],
          ] as const
        ).map(([label, value]) => (
          <p key={label}>
            <span className="numeral block text-2xl leading-tight">{wholeNumber(value)}</span>
            <span className="text-xs text-muted-foreground">{label === "kcal" ? label : `${label}, g`}</span>
          </p>
        ))}
      </div>

      <div>
        {source.type === "new" ? null : (
          <button
            type="button"
            aria-expanded={showValues}
            onClick={() => setShowValues((shown) => !shown)}
            className="flex h-11 w-full items-center justify-between rounded-lg text-sm font-semibold text-rose-ink outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
          >
            Correct the values
            <ChevronDown
              className={cn("size-4.5 transition-transform duration-200", showValues && "rotate-180")}
              aria-hidden
            />
          </button>
        )}
        {showValues ? (
          <div className="grid gap-4 pt-1">
            {source.type === "new" ? null : (
              <Field label="Name" error={errors.name}>
                <Input
                  value={draft.name}
                  maxLength={120}
                  onChange={(event) => change({ name: event.target.value })}
                />
              </Field>
            )}
            <div className="grid grid-cols-2 gap-3">
              <Field label="One serving is" error={errors.serving_label}>
                <Input
                  value={draft.serving_label}
                  maxLength={60}
                  onChange={(event) => change({ serving_label: event.target.value })}
                />
              </Field>
              <Field label="Price" suffix="RM" error={errors.price_rm} optional>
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
          </div>
        ) : null}
      </div>

      {source.type === "new" ? (
        <SwitchRow
          label="Keep in my foods"
          description="So it's one tap next time"
          checked={saveFood}
          onCheckedChange={setSaveFood}
          className="py-0"
        />
      ) : (
        <Field label="Note" optional error={errors.note}>
          <Textarea
            value={note}
            maxLength={500}
            className="min-h-12"
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
      )}

      <div className="flex gap-2">
        {editing ? (
          <Button
            variant="outline"
            size="icon"
            className="size-13"
            aria-label="Remove entry"
            onClick={remove}
            disabled={pending}
          >
            <Trash2 className="text-destructive" aria-hidden />
          </Button>
        ) : null}
        <Button type="submit" size="lg" className="flex-1" pending={pending}>
          {editing ? "Save changes" : `Add to ${MEAL_LABELS[meal].toLowerCase()}`}
        </Button>
      </div>
    </form>
  );
}
