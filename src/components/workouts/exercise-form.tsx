"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { SwitchRow } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { deleteExercise, saveExercise } from "@/lib/actions/workouts";
import type { ProgrammeExercise } from "@/lib/data/workouts";
import type { ExerciseGuide } from "@/lib/exercise-library";
import { KIND_LABELS, usesReps, usesWeight, type ExerciseKind } from "@/lib/workouts";

const text = (value: number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

export type ExerciseSource =
  | { type: "edit"; exercise: ProgrammeExercise }
  | { type: "library"; guide: ExerciseGuide }
  | { type: "new"; name: string };

function startingValues(source: ExerciseSource) {
  if (source.type === "edit") {
    const { exercise } = source;
    return {
      name: exercise.name,
      kind: exercise.kind,
      muscles: exercise.muscles.join(", "),
      sets: text(exercise.sets),
      reps_min: text(exercise.reps_min),
      reps_max: text(exercise.reps_max),
      per_side: exercise.per_side,
      duration: text(
        exercise.kind === "cardio" ? (exercise.duration_seconds ?? 600) / 60 : exercise.duration_seconds,
      ),
      rest_seconds: text(exercise.rest_seconds),
      target_weight_kg: text(exercise.target_weight_kg),
      note: exercise.note ?? "",
      instructions: exercise.instructions.join("\n"),
    };
  }
  const guide = source.type === "library" ? source.guide : null;
  return {
    name: guide?.name ?? (source.type === "new" ? source.name : ""),
    kind: guide?.kind ?? ("strength" as ExerciseKind),
    muscles: guide?.muscles.join(", ") ?? "",
    sets: text(guide?.defaults.sets ?? 3),
    reps_min: text(guide?.defaults.reps_min ?? 10),
    reps_max: text(guide?.defaults.reps_max ?? 12),
    per_side: guide?.defaults.per_side ?? false,
    duration: text(
      guide?.kind === "cardio"
        ? (guide.defaults.duration_seconds ?? 600) / 60
        : (guide?.defaults.duration_seconds ?? 30),
    ),
    rest_seconds: text(guide?.defaults.rest_seconds ?? 60),
    target_weight_kg: "",
    note: "",
    instructions: guide?.steps.join("\n") ?? "",
  };
}

export function ExerciseForm({
  planId,
  source,
  onDone,
}: {
  planId: string;
  source: ExerciseSource;
  onDone: () => void;
}) {
  const [values, setValues] = useState(() => startingValues(source));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const editing = source.type === "edit" ? source.exercise : null;
  const change = (next: Partial<typeof values>) => setValues((current) => ({ ...current, ...next }));
  const cardio = values.kind === "cardio";

  const save = () => {
    const length = Number(values.duration.trim().replace(",", "."));
    run(
      () =>
        saveExercise(planId, editing?.id ?? null, {
          name: values.name,
          kind: values.kind,
          muscles: values.muscles
            .split(",")
            .map((muscle) => muscle.trim())
            .filter(Boolean),
          sets: values.sets,
          reps_min: values.reps_min,
          reps_max: values.reps_max,
          per_side: values.per_side,
          duration_seconds: usesReps(values.kind)
            ? null
            : Number.isFinite(length)
              ? Math.round(length * (cardio ? 60 : 1))
              : values.duration,
          rest_seconds: values.rest_seconds,
          target_weight_kg: values.target_weight_kg,
          note: values.note,
          instructions: values.instructions
            .split("\n")
            .map((step) => step.trim())
            .filter(Boolean),
        }),
      {
        success: editing ? "Changes saved" : `${values.name.trim()} added`,
        onSuccess: onDone,
        onError: (_, fields) => {
          setErrors(fields ?? {});
          return Boolean(fields && Object.keys(fields).length > 0);
        },
      },
    );
  };

  const remove = async () => {
    if (!editing) return;
    const sure = await confirm({
      title: `Remove ${editing.name}?`,
      description: "It leaves this day. Everything you logged before stays in your history.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (sure) run(() => deleteExercise(editing.id), { success: "Removed from this day", onSuccess: onDone });
  };

  const listError = (key: string) =>
    errors[key] ?? Object.entries(errors).find(([path]) => path.startsWith(`${key}.`))?.[1];

  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <Field label="Exercise" error={errors.name}>
        <Input
          value={values.name}
          maxLength={80}
          placeholder="Cable crunch"
          onChange={(event) => change({ name: event.target.value })}
        />
      </Field>
      <Field label="Type">
        <Select
          value={values.kind}
          onChange={(event) => change({ kind: event.target.value as ExerciseKind })}
        >
          {Object.entries(KIND_LABELS).map(([kind, label]) => (
            <option key={kind} value={kind}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Sets" error={errors.sets}>
          <Input
            inputMode="numeric"
            value={values.sets}
            onChange={(event) => change({ sets: event.target.value })}
          />
        </Field>
        {usesReps(values.kind) ? (
          <>
            <Field label="Reps from" error={errors.reps_min}>
              <Input
                inputMode="numeric"
                value={values.reps_min}
                onChange={(event) => change({ reps_min: event.target.value })}
              />
            </Field>
            <Field label="to" error={errors.reps_max}>
              <Input
                inputMode="numeric"
                value={values.reps_max}
                onChange={(event) => change({ reps_max: event.target.value })}
              />
            </Field>
          </>
        ) : (
          <Field
            label="Time"
            suffix={cardio ? "min" : "sec"}
            error={errors.duration_seconds}
            className="col-span-2"
          >
            <Input
              inputMode="decimal"
              value={values.duration}
              onChange={(event) => change({ duration: event.target.value })}
            />
          </Field>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Rest" suffix="sec" error={errors.rest_seconds}>
          <Input
            inputMode="numeric"
            value={values.rest_seconds}
            onChange={(event) => change({ rest_seconds: event.target.value })}
          />
        </Field>
        {usesWeight(values.kind) ? (
          <Field
            label={values.kind === "assisted" ? "Help" : "Weight"}
            suffix="kg"
            optional
            error={errors.target_weight_kg}
          >
            <Input
              inputMode="decimal"
              value={values.target_weight_kg}
              onChange={(event) => change({ target_weight_kg: event.target.value })}
            />
          </Field>
        ) : null}
      </div>
      {cardio ? null : (
        <SwitchRow
          label="Each side"
          description="One leg or one arm at a time"
          checked={values.per_side}
          onCheckedChange={(checked) => change({ per_side: checked })}
          className="py-0"
        />
      )}
      <Field label="Muscles" hint="Separate them with commas" optional error={listError("muscles")}>
        <Input
          value={values.muscles}
          maxLength={330}
          placeholder="Glutes, Hamstrings"
          onChange={(event) => change({ muscles: event.target.value })}
        />
      </Field>
      <Field label="How to do it" hint="One step on each line" optional error={listError("instructions")}>
        <Textarea
          value={values.instructions}
          maxLength={4800}
          onChange={(event) => change({ instructions: event.target.value })}
        />
      </Field>
      <Field label="Note to yourself" optional error={errors.note}>
        <Input
          value={values.note}
          maxLength={500}
          placeholder="Seat on 4, feet high"
          onChange={(event) => change({ note: event.target.value })}
        />
      </Field>
      <div className="flex gap-2">
        {editing ? (
          <Button
            variant="outline"
            size="icon"
            className="size-13"
            aria-label="Remove exercise"
            onClick={() => void remove()}
            disabled={pending}
          >
            <Trash2 className="text-destructive" aria-hidden />
          </Button>
        ) : null}
        <Button type="submit" size="lg" className="flex-1" pending={pending}>
          {editing ? "Save changes" : "Add to this day"}
        </Button>
      </div>
    </form>
  );
}
