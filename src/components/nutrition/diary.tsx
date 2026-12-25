"use client";

import { useState } from "react";
import { ChevronLeft, Plus, RotateCcw } from "lucide-react";
import { MealArt } from "@/components/illustrations/meal-art";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { logPlannedMeal, repeatMeal } from "@/lib/actions/nutrition";
import type { DiaryEntry, Food, PlannedMeal, RepeatCandidate } from "@/lib/data/nutrition";
import { relativeDay, type IsoDate } from "@/lib/dates";
import { MEAL_LABELS, MEAL_SLOTS, sumMacros, type MealSlot } from "@/lib/nutrition";
import { compactNumber, wholeNumber } from "@/lib/utils";
import { EntryForm, type EntrySource } from "./entry-form";
import { FoodPicker } from "./food-picker";
import { LogMealButton } from "./log-meal-button";
import { MacroLine } from "./macro-fields";

type SheetState = { slot: MealSlot; source: EntrySource | null } | null;

export function Diary({
  date,
  entries,
  planned,
  foods,
  recentIds,
  repeat,
  initialSlot,
}: {
  date: IsoDate;
  entries: DiaryEntry[];
  planned: PlannedMeal[];
  foods: Food[];
  recentIds: string[];
  repeat: Partial<Record<MealSlot, RepeatCandidate>>;
  initialSlot: MealSlot | null;
}) {
  const { run: runRepeat, pending: repeatPending } = useAction();
  const [sheet, setSheet] = useState<SheetState>(initialSlot ? { slot: initialSlot, source: null } : null);
  // Keeps the content in place while the sheet slides away.
  const [shown, setShown] = useState<NonNullable<SheetState>>(sheet ?? { slot: "breakfast", source: null });
  const open = (next: NonNullable<SheetState>) => {
    setShown(next);
    setSheet(next);
  };
  const close = () => setSheet(null);
  const repeatOne = (slot: MealSlot, candidate: RepeatCandidate) =>
    runRepeat(() => repeatMeal(date, slot), { success: `Added ${candidate.name}` });
  const editing = shown.source?.type === "edit";

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        {MEAL_SLOTS.map((slot) => {
          const eaten = entries.filter((entry) => entry.meal_type === slot);
          const waiting = planned.filter((meal) => meal.meal_type === slot && !meal.logged);
          const total = sumMacros(eaten.map((entry) => entry.total));
          const candidate = repeat[slot];
          return (
            <Card key={slot} className="content-start">
              <header className="mb-2 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[1.45rem] leading-tight">{MEAL_LABELS[slot]}</h2>
                  {eaten.length > 0 ? (
                    <p className="text-[0.8125rem] text-muted-foreground">
                      <MacroLine {...total} />
                    </p>
                  ) : null}
                </div>
                <span className="flex shrink-0 items-center gap-2">
                  {candidate ? (
                    <Button
                      variant="ghost"
                      size="icon"
                      pending={repeatPending}
                      aria-label={`Repeat ${candidate.name} for ${MEAL_LABELS[slot].toLowerCase()}`}
                      title={`Repeat ${candidate.name}`}
                      onClick={() => repeatOne(slot, candidate)}
                    >
                      <RotateCcw aria-hidden />
                    </Button>
                  ) : null}
                  <Button
                    variant="soft"
                    size="icon"
                    aria-label={`Add to ${MEAL_LABELS[slot].toLowerCase()}`}
                    onClick={() => open({ slot, source: null })}
                  >
                    <Plus aria-hidden />
                  </Button>
                </span>
              </header>
              {candidate && eaten.length === 0 ? (
                <Button
                  variant="soft"
                  size="sm"
                  pending={repeatPending}
                  className="mb-2 w-full justify-start"
                  onClick={() => repeatOne(slot, candidate)}
                >
                  <RotateCcw aria-hidden />
                  <span className="min-w-0 truncate">Repeat {candidate.name}</span>
                  <span className="hidden shrink-0 text-muted-foreground min-[370px]:inline">
                    {relativeDay(candidate.logged_on, date)} · about {wholeNumber(candidate.calories)} kcal
                  </span>
                </Button>
              ) : null}
              <ul className="-mx-1.5">
                {eaten.map((entry) => (
                  <li key={entry.id}>
                    <button
                      type="button"
                      onClick={() => open({ slot, source: { type: "edit", entry } })}
                      className="flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
                    >
                      <MealArt imageKey={entry.image_key} className="size-14" sizes="56px" />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-2 leading-snug font-semibold">{entry.name}</span>
                        <span className="block text-[0.8125rem] leading-snug text-muted-foreground">
                          {entry.servings === 1
                            ? entry.serving_label
                            : `${compactNumber(entry.servings, 2)} × ${entry.serving_label}`}
                          {entry.is_approximate ? ", estimated" : ""}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="numeral block text-xl leading-tight">
                          {wholeNumber(entry.total.calories)}
                        </span>
                        <span className="text-xs text-muted-foreground">kcal</span>
                      </span>
                      <span className="sr-only">Edit</span>
                    </button>
                  </li>
                ))}
                {eaten.length === 0
                  ? waiting.map((meal) => (
                      <li key={meal.id} className="flex items-center gap-3 p-1.5">
                        <MealArt imageKey={meal.image_key} className="size-14" sizes="56px" />
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 leading-snug font-semibold">{meal.name}</span>
                          <span className="block text-[0.8125rem] text-muted-foreground">
                            Planned, about {wholeNumber(meal.calories)}&nbsp;kcal
                          </span>
                        </span>
                        <LogMealButton id={meal.id} name={meal.name} date={date} logged={false} />
                      </li>
                    ))
                  : null}
              </ul>
              {eaten.length === 0 && waiting.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nothing here yet. Add it whenever you like.</p>
              ) : null}
            </Card>
          );
        })}
      </div>

      <Sheet
        open={sheet !== null}
        onOpenChange={(next) => (next ? null : close())}
        title={editing ? "Edit entry" : `Add to ${MEAL_LABELS[shown.slot].toLowerCase()}`}
      >
        {shown.source ? (
          <>
            {editing ? null : (
              <Button
                variant="ghost"
                size="sm"
                className="-ml-3 mb-3"
                onClick={() => setShown({ slot: shown.slot, source: null })}
              >
                <ChevronLeft aria-hidden /> Back to the list
              </Button>
            )}
            <EntryForm
              key={
                shown.source.type === "edit"
                  ? shown.source.entry.id
                  : shown.source.type === "food"
                    ? shown.source.food.id
                    : "new"
              }
              source={shown.source}
              slot={shown.slot}
              date={date}
              onDone={close}
            />
          </>
        ) : (
          <FoodPicker
            foods={foods}
            recentIds={recentIds}
            slot={shown.slot}
            onPick={(food) => setShown({ slot: shown.slot, source: { type: "food", food } })}
            onCreate={(name) => setShown({ slot: shown.slot, source: { type: "new", name } })}
          >
            <PlannedChoices
              meals={planned.filter((meal) => !meal.logged)}
              slot={shown.slot}
              date={date}
              onDone={close}
            />
          </FoodPicker>
        )}
      </Sheet>
    </>
  );
}

function PlannedChoices({
  meals,
  slot,
  date,
  onDone,
}: {
  meals: PlannedMeal[];
  slot: MealSlot;
  date: IsoDate;
  onDone: () => void;
}) {
  const { run, pending } = useAction();
  if (meals.length === 0) return null;
  return (
    <section className="mb-4">
      <h3 className="mb-1 font-sans text-[0.8125rem] font-semibold text-muted-foreground">
        Planned for this day
      </h3>
      <ul>
        {meals.map((meal) => (
          <li key={meal.id}>
            <button
              type="button"
              disabled={pending}
              onClick={() =>
                run(() => logPlannedMeal(meal.id, date, slot), {
                  success: `Added to ${MEAL_LABELS[slot].toLowerCase()}`,
                  onSuccess: onDone,
                })
              }
              className="flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35 disabled:opacity-60"
            >
              <MealArt imageKey={meal.image_key} className="size-14" sizes="56px" />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 leading-snug font-semibold">{meal.name}</span>
                <span className="block text-[0.8125rem] text-muted-foreground">
                  {MEAL_LABELS[meal.meal_type]}, about {wholeNumber(meal.calories)}&nbsp;kcal
                </span>
              </span>
              <Plus className="size-5 shrink-0 text-rose-ink" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
