"use client";

import { useOptimistic, useState } from "react";
import { ArrowDown, ArrowUp, ChevronLeft, MoreHorizontal, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { Segmented } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { reorderExercises, savePlanDay } from "@/lib/actions/workouts";
import type { ProgrammeDay } from "@/lib/data/workouts";
import { INTENSITY_LABELS, describePrescription, estimateMinutes, type DayIntensity } from "@/lib/workouts";
import { cn, compactNumber, plural } from "@/lib/utils";
import { ExerciseFigure } from "./exercise-figure";
import { ExerciseForm, type ExerciseSource } from "./exercise-form";
import { ExercisePicker } from "./exercise-picker";

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

type Panel = { mode: "day" } | { mode: "pick" } | { mode: "form"; source: ExerciseSource };

export function PlanEditor({ days, initialDay }: { days: ProgrammeDay[]; initialDay: number }) {
  const [weekday, setWeekday] = useState(initialDay);
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<Panel>({ mode: "day" });
  const { run } = useAction();
  const day = days.find((entry) => entry.weekday === weekday);
  const [exercises, reorder] = useOptimistic(
    day?.exercises ?? [],
    (_, next: ProgrammeDay["exercises"]) => next,
  );

  const show = (next: Panel) => {
    setPanel(next);
    setOpen(true);
  };
  const move = (index: number, change: -1 | 1) => {
    if (!day) return;
    const next = [...exercises];
    [next[index], next[index + change]] = [next[index + change], next[index]];
    run(() => {
      reorder(next);
      return reorderExercises(
        day.id,
        next.map((exercise) => exercise.id),
      );
    });
  };

  return (
    <>
      <div className="mb-4 grid grid-cols-7 gap-1 rounded-2xl border border-border/70 bg-card p-1.5 shadow-card">
        {WEEKDAYS.map((name, index) => {
          const selected = weekday === index + 1;
          return (
            <button
              key={name}
              type="button"
              aria-pressed={selected}
              onClick={() => setWeekday(index + 1)}
              className={cn(
                "h-12 rounded-xl text-sm font-semibold transition-colors duration-200 outline-none focus-visible:ring-4 focus-visible:ring-ring/35",
                selected ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <span className="sr-only">{name}</span>
              <span aria-hidden>{name.slice(0, 2)}</span>
            </button>
          );
        })}
      </div>

      {day ? (
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[0.8125rem] font-semibold text-rose-ink">
                {WEEKDAYS[weekday - 1]}, {INTENSITY_LABELS[day.intensity].toLowerCase()}
              </p>
              <h2 className="text-[1.75rem] leading-tight">{day.title}</h2>
              <p className="text-[0.8125rem] text-muted-foreground">
                {exercises.length > 0
                  ? `${plural(exercises.length, "exercise")}, about ${estimateMinutes(exercises)} min`
                  : "No exercises"}
              </p>
            </div>
            <Button
              variant="soft"
              size="icon"
              aria-label="Edit this day"
              onClick={() => show({ mode: "day" })}
            >
              <Pencil aria-hidden />
            </Button>
          </div>
          {day.note ? <p className="mt-3 text-sm">{day.note}</p> : null}

          <ol className="mt-4 -mx-1.5">
            {exercises.map((exercise, index) => (
              <li key={exercise.id} className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => show({ mode: "form", source: { type: "edit", exercise } })}
                  className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
                >
                  <ExerciseFigure
                    exerciseKey={exercise.key}
                    name={exercise.name}
                    animate={false}
                    className="aspect-square size-14 shrink-0 rounded-xl"
                  />
                  <span className="min-w-0">
                    <span className="block leading-snug font-semibold">{exercise.name}</span>
                    <span className="block text-[0.8125rem] text-muted-foreground">
                      {describePrescription(exercise)}
                      {exercise.target_weight_kg ? `, ${compactNumber(exercise.target_weight_kg)} kg` : ""}
                    </span>
                  </span>
                </button>
                <Menu>
                  <MenuTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label={`Options for ${exercise.name}`}>
                      <MoreHorizontal className="size-5" aria-hidden />
                    </Button>
                  </MenuTrigger>
                  <MenuContent>
                    <MenuItem onSelect={() => show({ mode: "form", source: { type: "edit", exercise } })}>
                      <Pencil aria-hidden /> Edit
                    </MenuItem>
                    <MenuItem disabled={index === 0} onSelect={() => move(index, -1)}>
                      <ArrowUp aria-hidden /> Move up
                    </MenuItem>
                    <MenuItem disabled={index === exercises.length - 1} onSelect={() => move(index, 1)}>
                      <ArrowDown aria-hidden /> Move down
                    </MenuItem>
                  </MenuContent>
                </Menu>
              </li>
            ))}
          </ol>
          <Button variant="soft" size="lg" className="mt-4 w-full" onClick={() => show({ mode: "pick" })}>
            <Plus aria-hidden /> Add an exercise
          </Button>
        </Card>
      ) : null}
      <p className="mt-4 px-4 text-center text-[0.8125rem] text-muted-foreground">
        Six visits don&apos;t need to be six hard ones. A light day and a rest day keep you growing.
      </p>

      {day ? (
        <Sheet
          open={open}
          onOpenChange={setOpen}
          title={
            panel.mode === "day"
              ? WEEKDAYS[weekday - 1]
              : panel.mode === "pick"
                ? "Add an exercise"
                : panel.source.type === "edit"
                  ? "Edit exercise"
                  : "Add an exercise"
          }
        >
          {panel.mode === "day" ? (
            <DayForm key={day.id} day={day} onDone={() => setOpen(false)} />
          ) : panel.mode === "pick" ? (
            <ExercisePicker
              onPick={(guide) => setPanel({ mode: "form", source: { type: "library", guide } })}
              onCreate={(name) => setPanel({ mode: "form", source: { type: "new", name } })}
            />
          ) : (
            <>
              {panel.source.type === "edit" ? null : (
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-3 mb-3"
                  onClick={() => setPanel({ mode: "pick" })}
                >
                  <ChevronLeft aria-hidden /> Back to the list
                </Button>
              )}
              <ExerciseForm
                key={
                  panel.source.type === "edit"
                    ? panel.source.exercise.id
                    : panel.source.type === "library"
                      ? panel.source.guide.key
                      : "new"
                }
                planId={day.id}
                source={panel.source}
                onDone={() => setOpen(false)}
              />
            </>
          )}
        </Sheet>
      ) : null}
    </>
  );
}

function DayForm({ day, onDone }: { day: ProgrammeDay; onDone: () => void }) {
  const [title, setTitle] = useState(day.title);
  const [intensity, setIntensity] = useState<DayIntensity>(day.intensity);
  const [note, setNote] = useState(day.note ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        run(() => savePlanDay(day.id, { title, intensity, note }), {
          success: "Changes saved",
          onSuccess: onDone,
          onError: (_, fields) => {
            setErrors(fields ?? {});
            return Boolean(fields && Object.keys(fields).length > 0);
          },
        });
      }}
    >
      <Field label="Name" error={errors.title}>
        <Input value={title} maxLength={80} onChange={(event) => setTitle(event.target.value)} />
      </Field>
      <Segmented<DayIntensity>
        label="How hard"
        value={intensity}
        onChange={setIntensity}
        options={[
          { value: "focus", label: "Strength" },
          { value: "light", label: "Light" },
          { value: "rest", label: "Rest" },
        ]}
      />
      <Field label="Note" optional error={errors.note}>
        <Textarea
          value={note}
          maxLength={500}
          placeholder="Keep it easy after yesterday's legs"
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      <Button type="submit" size="lg" pending={pending}>
        Save changes
      </Button>
    </form>
  );
}
