"use client";

import { useState } from "react";
import { RadioGroup } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Label } from "@/components/ui/field";
import { PillGroup } from "@/components/ui/segmented";
import { useAction } from "@/hooks/use-action";
import { saveHabit } from "@/lib/actions/wellbeing";
import type { HabitDefinition } from "@/lib/data/wellbeing";
import {
  HABIT_CATEGORIES,
  HABIT_CATEGORY_LABELS,
  HABIT_ICONS,
  type HabitIcon as HabitIconName,
} from "@/lib/habits";
import type { HabitInput } from "@/lib/validation/schemas";
import { HABIT_ICON_MAP, HabitIcon } from "./habit-icon";

const IDEAS: HabitInput[] = [
  { name: "Ten quiet minutes with a book", icon: "book", category: "care" },
  { name: "Morning sunlight", icon: "sun", category: "care" },
  { name: "Walk after lunch", icon: "footprints", category: "move" },
  { name: "Phone away before bed", icon: "phone-off", category: "recover" },
  { name: "Warm shower and moisturiser", icon: "bath", category: "care" },
];

export function HabitForm({
  habit,
  taken,
  onDone,
}: {
  habit: HabitDefinition | null;
  taken: string[];
  onDone: () => void;
}) {
  const [values, setValues] = useState<HabitInput>(() => ({
    name: habit?.name ?? "",
    icon: (HABIT_ICONS as readonly string[]).includes(habit?.icon ?? "")
      ? (habit!.icon as HabitIconName)
      : "flower",
    category: habit?.category ?? "care",
  }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  const change = (next: Partial<HabitInput>) => setValues((current) => ({ ...current, ...next }));
  const ideas = habit ? [] : IDEAS.filter((idea) => !taken.includes(idea.name));

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveHabit(habit?.id ?? null, values), {
          success: habit ? "Changes saved" : "Planted. Enjoy watching it grow.",
          onSuccess: onDone,
          onError: (_, fields) => {
            setErrors(fields ?? {});
            return Boolean(fields?.name);
          },
        });
      }}
    >
      {ideas.length > 0 ? (
        <div
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 sm:-mx-7 sm:px-7"
          role="group"
          aria-label="Ideas"
        >
          {ideas.map((idea) => (
            <Button key={idea.name} variant="soft" size="sm" onClick={() => setValues(idea)}>
              <HabitIcon name={idea.icon} className="size-4" /> {idea.name}
            </Button>
          ))}
        </div>
      ) : null}
      <Field label="Habit" error={errors.name}>
        <Input
          value={values.name}
          maxLength={80}
          placeholder="Stretch for five minutes"
          onChange={(event) => change({ name: event.target.value })}
        />
      </Field>
      <div className="grid gap-2">
        <Label asChild>
          <span id="habit-icon-label">Picture</span>
        </Label>
        <RadioGroup.Root
          value={values.icon}
          onValueChange={(icon) => change({ icon: icon as HabitIconName })}
          aria-labelledby="habit-icon-label"
          className="grid grid-cols-8 gap-1.5"
        >
          {HABIT_ICONS.map((icon) => (
            <RadioGroup.Item
              key={icon}
              value={icon}
              aria-label={HABIT_ICON_MAP[icon].label}
              className="grid aspect-square place-items-center rounded-full bg-blush text-rose-ink transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/35 data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
            >
              <HabitIcon name={icon} className="size-[46%]" />
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
      </div>
      <div className="grid gap-2">
        <Label asChild>
          <span>It helps me</span>
        </Label>
        <PillGroup
          label="It helps me"
          value={values.category}
          onChange={(category) => change({ category })}
          options={HABIT_CATEGORIES.map((value) => ({ value, label: HABIT_CATEGORY_LABELS[value] }))}
        />
      </div>
      <Button type="submit" size="lg" pending={pending}>
        {habit ? "Save changes" : "Plant this habit"}
      </Button>
    </form>
  );
}
