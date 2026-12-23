"use client";

import { useState } from "react";
import { RadioGroup } from "radix-ui";
import { HabitFlower } from "@/components/illustrations/flower";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";

export const ENERGY_LABELS = ["", "Tough today", "A bit heavy", "Good", "Strong", "Amazing"];

export interface FinishAnswers {
  minutes: string;
  energy: number | null;
  note: string;
}

export function FinishSheet({
  open,
  onOpenChange,
  done,
  total,
  minutes: suggested,
  pending,
  errors,
  onFinish,
  onDiscard,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  done: number;
  total: number;
  minutes: number;
  pending: boolean;
  errors: Record<string, string>;
  onFinish: (answers: FinishAnswers) => void;
  onDiscard: () => void;
}) {
  const [energy, setEnergy] = useState<number | null>(null);
  const [minutes, setMinutes] = useState<string | null>(null);
  const [note, setNote] = useState("");

  if (done === 0) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange} title="Nothing ticked yet">
        <p className="mb-5 text-muted-foreground">
          Tap the flower next to a set when you finish it. Not feeling it today? That is fine too.
        </p>
        <div className="grid gap-2">
          <Button size="lg" onClick={() => onOpenChange(false)}>
            Keep going
          </Button>
          <Button variant="ghost" onClick={onDiscard}>
            Close this workout without saving
          </Button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title="How did it feel?"
      description={
        done === total ? "Every set done. Wonderful work." : `${done} of ${total} sets. That counts in full.`
      }
    >
      <form
        className="grid gap-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          onFinish({ minutes: minutes ?? String(suggested), energy, note });
        }}
      >
        <div>
          <RadioGroup.Root
            aria-label="How it felt"
            value={energy === null ? "" : String(energy)}
            onValueChange={(value) => setEnergy(Number(value))}
            className="flex justify-between"
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <RadioGroup.Item
                key={value}
                value={String(value)}
                aria-label={ENERGY_LABELS[value]}
                className="grid size-14 place-items-center rounded-full transition-transform outline-none focus-visible:ring-4 focus-visible:ring-ring/35 active:scale-90"
              >
                <HabitFlower done={energy !== null && value <= energy} className="size-12" />
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
          <p className="mt-1 h-5 text-center text-sm font-semibold text-rose-ink" aria-hidden>
            {energy === null ? "" : ENERGY_LABELS[energy]}
          </p>
        </div>
        <Field label="Time" suffix="min" error={errors.duration_seconds}>
          <Input
            inputMode="numeric"
            value={minutes ?? String(suggested)}
            onChange={(event) => setMinutes(event.target.value)}
          />
        </Field>
        <Field label="A note for next time" optional error={errors.note}>
          <Textarea
            value={note}
            maxLength={1000}
            placeholder="Seat on 4. Felt strong on the last set."
            onChange={(event) => setNote(event.target.value)}
          />
        </Field>
        <Button type="submit" size="lg" pending={pending}>
          Finish workout
        </Button>
      </form>
    </Sheet>
  );
}
