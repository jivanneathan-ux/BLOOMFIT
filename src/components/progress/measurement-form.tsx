"use client";

import { useState } from "react";
import { ToggleGroup } from "radix-ui";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { useAction } from "@/hooks/use-action";
import { saveMeasurement } from "@/lib/actions/progress";
import type { IsoDate } from "@/lib/dates";
import {
  CONTEXT_OPTIONS,
  METRICS,
  METRIC_INFO,
  type Measurement,
  type MeasurementContext,
  type Metric,
} from "@/lib/progress";

const text = (value: number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

/** Every number is optional, so a check-in can be as small as she likes. */
export function MeasurementForm({
  entry,
  today,
  latest,
  onDone,
}: {
  entry: Measurement | null;
  today: IsoDate;
  latest: Measurement | null;
  onDone: () => void;
}) {
  const [date, setDate] = useState(entry?.measured_on ?? today);
  const [values, setValues] = useState<Record<Metric, string>>(() => ({
    weight_kg: text(entry?.weight_kg),
    waist_cm: text(entry?.waist_cm),
    hips_cm: text(entry?.hips_cm),
    thigh_cm: text(entry?.thigh_cm),
  }));
  const [context, setContext] = useState<MeasurementContext[]>(
    (entry?.context as MeasurementContext[] | undefined) ?? [],
  );
  const [note, setNote] = useState(entry?.note ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveMeasurement(entry?.id ?? null, { measured_on: date, ...values, context, note }), {
          success: entry ? "Changes saved" : "Check-in saved",
          onSuccess: onDone,
          onError: (_, fields) => {
            setErrors(fields ?? {});
            return Boolean(fields && Object.keys(fields).length > 0);
          },
        });
      }}
    >
      <Field label="Day" error={errors.measured_on}>
        <Input type="date" value={date} max={today} onChange={(event) => setDate(event.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        {METRICS.map((metric) => (
          <Field
            key={metric}
            label={METRIC_INFO[metric].label}
            suffix={METRIC_INFO[metric].unit}
            error={errors[metric]}
          >
            <Input
              inputMode="decimal"
              value={values[metric]}
              placeholder={text(latest?.[metric])}
              onChange={(event) => setValues((current) => ({ ...current, [metric]: event.target.value }))}
            />
          </Field>
        ))}
      </div>
      <p className="-mt-2 text-[0.8125rem] text-muted-foreground">
        Fill in only what you like. Measuring at the same time of day keeps it comparable.
      </p>
      <div className="grid gap-2">
        <p id="context-label" className="text-sm font-semibold">
          Anything going on?{" "}
          <span className="font-normal text-muted-foreground">It helps explain small changes.</span>
        </p>
        <ToggleGroup.Root
          type="multiple"
          value={context}
          onValueChange={(next) => setContext(next as MeasurementContext[])}
          aria-labelledby="context-label"
          className="flex flex-wrap gap-2"
        >
          {CONTEXT_OPTIONS.map(({ value, label }) => (
            <ToggleGroup.Item
              key={value}
              value={value}
              className="h-10 rounded-full border border-input bg-card px-4 text-[0.8125rem] font-semibold text-muted-foreground transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/35 data-[state=on]:border-transparent data-[state=on]:bg-accent data-[state=on]:text-accent-foreground"
            >
              {label}
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      </div>
      <Field label="Note" optional error={errors.note}>
        <Textarea
          value={note}
          maxLength={500}
          placeholder="My jeans feel looser"
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      {errors.form ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {errors.form}
        </p>
      ) : null}
      <Button type="submit" size="lg" pending={pending}>
        {entry ? "Save changes" : "Save check-in"}
      </Button>
    </form>
  );
}
