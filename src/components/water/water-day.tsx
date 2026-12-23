"use client";

import { useOptimistic, useState } from "react";
import { GlassWater, Pencil, Plus, Trash2 } from "lucide-react";
import { WaterGlass } from "@/components/illustrations/water-glass";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { addWater, deleteWater, setWaterGoal } from "@/lib/actions/wellbeing";
import type { WaterEntry } from "@/lib/data/wellbeing";
import type { IsoDate } from "@/lib/dates";
import { percent, wholeNumber } from "@/lib/utils";
import { WaterAmountSheet } from "./water-amount-sheet";

/** A drink on the list. `time` is null when it was added on another day than it belongs to. */
export type Drink = Pick<WaterEntry, "id" | "amount_ml"> & { time: string | null };

type Change = { type: "add"; amount: number } | { type: "remove"; id: string };

export function WaterDay({
  drinks: saved,
  goal,
  date,
  isToday,
}: {
  drinks: Drink[];
  goal: number;
  date: IsoDate;
  isToday: boolean;
}) {
  const { run } = useAction();
  const [customOpen, setCustomOpen] = useState(false);
  const [goalOpen, setGoalOpen] = useState(false);
  const [drinks, change] = useOptimistic(saved, (current, next: Change) =>
    next.type === "add"
      ? [{ id: `new-${current.length}`, amount_ml: next.amount, time: null }, ...current]
      : current.filter((drink) => drink.id !== next.id),
  );
  const total = drinks.reduce((sum, drink) => sum + drink.amount_ml, 0);
  const share = percent(total, goal);
  const left = Math.max(0, goal - total);

  const add = (amount: number) =>
    run(() => {
      change({ type: "add", amount });
      return addWater(amount, date);
    });
  const remove = (drink: Drink) =>
    run(
      () => {
        change({ type: "remove", id: drink.id });
        return deleteWater(drink.id);
      },
      { success: "Removed", undo: () => add(drink.amount_ml) },
    );

  return (
    <>
      <Card className="bg-linear-to-b from-lavender to-card text-center">
        <WaterGlass percent={share} className="mx-auto h-60" />
        <p className="mt-4" aria-live="polite">
          <span className="numeral text-[3.2rem] leading-none">{wholeNumber(total)}</span>
          <span className="text-muted-foreground"> of {wholeNumber(goal)} ml</span>
        </p>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {share >= 100
            ? "You reached your goal. Fresh as dew!"
            : total === 0
              ? isToday
                ? "A glass now is a lovely way to begin."
                : "Nothing noted for this day."
              : isToday
                ? `${wholeNumber(left)} ml to go, whenever you're thirsty.`
                : "Every sip helped."}
        </p>
        <div className="mx-auto mt-5 flex max-w-sm gap-2">
          <Button size="lg" className="flex-1 px-3" onClick={() => add(250)}>
            +250 ml<span className="sr-only"> of water</span>
          </Button>
          <Button size="lg" className="flex-1 px-3" onClick={() => add(500)}>
            +500 ml<span className="sr-only"> of water</span>
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="size-13"
            aria-label="Add another amount"
            onClick={() => setCustomOpen(true)}
          >
            <Plus className="size-5" aria-hidden />
          </Button>
        </div>
        <Button variant="ghost" size="sm" className="mt-3" onClick={() => setGoalOpen(true)}>
          <Pencil aria-hidden /> Change my goal
        </Button>
      </Card>

      {drinks.length > 0 ? (
        <Card className="mt-4">
          <CardHeader title={isToday ? "Today's sips" : "Sips that day"} className="mb-1" />
          <ul className="divide-y divide-border">
            {drinks.map((drink) => (
              <li key={drink.id} className="flex items-center gap-3 py-2">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lavender text-lavender-ink">
                  <GlassWater className="size-4.5" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 font-semibold">{wholeNumber(drink.amount_ml)} ml</span>
                {drink.time ? <span className="text-sm text-muted-foreground">{drink.time}</span> : null}
                <Button
                  variant="ghost"
                  size="icon"
                  className="-mr-2 text-muted-foreground"
                  aria-label={`Remove ${drink.amount_ml} millilitres`}
                  disabled={drink.id.startsWith("new-")}
                  onClick={() => remove(drink)}
                >
                  <Trash2 className="size-4.5" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <WaterAmountSheet open={customOpen} onOpenChange={setCustomOpen} onAdd={add} />
      <Sheet
        open={goalOpen}
        onOpenChange={setGoalOpen}
        title="Your water goal"
        description="Drink more on hot days and gym days, and less when you don't need it."
      >
        <GoalForm goal={goal} onDone={() => setGoalOpen(false)} />
      </Sheet>
    </>
  );
}

const GOALS = [1500, 2000, 2500];

function GoalForm({ goal, onDone }: { goal: number; onDone: () => void }) {
  const [value, setValue] = useState(String(goal));
  const [error, setError] = useState<string>();
  const { run, pending } = useAction();
  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        run(() => setWaterGoal(value), {
          success: "Goal saved",
          onSuccess: onDone,
          onError: (message, fields) => {
            setError(fields?.form ?? message);
            return true;
          },
        });
      }}
    >
      <div className="grid grid-cols-3 gap-2">
        {GOALS.map((amount) => (
          <Button
            key={amount}
            variant={value === String(amount) ? "primary" : "lavender"}
            className="px-2"
            onClick={() => setValue(String(amount))}
          >
            {amount / 1000} L
          </Button>
        ))}
      </div>
      <Field label="Goal for a day" suffix="ml" error={error}>
        <Input inputMode="numeric" value={value} onChange={(event) => setValue(event.target.value)} />
      </Field>
      <Button type="submit" size="lg" pending={pending}>
        Save goal
      </Button>
    </form>
  );
}
