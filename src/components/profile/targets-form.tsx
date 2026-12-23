"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { saveTargets } from "@/lib/actions/settings";
import type { Targets } from "@/lib/nutrition";
import { wholeNumber } from "@/lib/utils";

const FIELDS = [
  { key: "calories", input: "calorie_target", label: "Calories", unit: "kcal" },
  { key: "protein_g", input: "protein_target_g", label: "Protein", unit: "g" },
  { key: "carbs_g", input: "carbs_target_g", label: "Carbs", unit: "g" },
  { key: "fat_g", input: "fat_target_g", label: "Fat", unit: "g" },
  { key: "water_ml", input: "water_target_ml", label: "Water", unit: "ml" },
] as const;
type InputKey = (typeof FIELDS)[number]["input"];

/** Her daily targets. Nothing in the app ever lowers them on its own. */
export function TargetsCard({ targets }: { targets: Targets }) {
  const [form, setForm] = useState({ open: false, run: 0 });
  return (
    <Card>
      <CardHeader
        title="Daily targets"
        description="Starting points, not limits"
        action={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Edit daily targets"
            onClick={() => setForm((current) => ({ open: true, run: current.run + 1 }))}
          >
            <Pencil className="size-4.5" aria-hidden />
          </Button>
        }
      />
      <dl className="grid grid-cols-3 gap-x-3 gap-y-4">
        {FIELDS.map(({ key, label, unit }) => (
          <div key={key}>
            <dt className="text-[0.8125rem] text-muted-foreground">{label}</dt>
            <dd>
              <span className="numeral text-[1.7rem] leading-tight">{wholeNumber(targets[key])}</span>
              <span className="text-sm text-muted-foreground"> {unit}</span>
            </dd>
          </div>
        ))}
      </dl>
      <Sheet
        open={form.open}
        onOpenChange={(open) => setForm((current) => ({ ...current, open }))}
        title="Daily targets"
        description="Only you change these. If you feel tired or hungry, more food is a good answer."
      >
        <TargetsForm
          key={form.run}
          targets={targets}
          onDone={() => setForm((current) => ({ ...current, open: false }))}
        />
      </Sheet>
    </Card>
  );
}

function TargetsForm({ targets, onDone }: { targets: Targets; onDone: () => void }) {
  const [values, setValues] = useState(
    () =>
      Object.fromEntries(FIELDS.map(({ key, input }) => [input, String(targets[key])])) as Record<
        InputKey,
        string
      >,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  const grams = (key: InputKey) => Number(values[key].replace(",", ".")) || 0;
  const fromMacros = Math.round(
    grams("protein_target_g") * 4 + grams("carbs_target_g") * 4 + grams("fat_target_g") * 9,
  );
  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => saveTargets(values), {
          success: "Targets saved",
          onSuccess: onDone,
          onError: (_, fields) => {
            setErrors(fields ?? {});
            return Boolean(fields);
          },
        });
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        {FIELDS.map(({ input, label, unit }, index) => (
          <Field
            key={input}
            label={label}
            suffix={unit}
            error={errors[input]}
            className={index === 0 ? "col-span-2" : undefined}
          >
            <Input
              inputMode="numeric"
              value={values[input]}
              onChange={(event) => setValues((current) => ({ ...current, [input]: event.target.value }))}
            />
          </Field>
        ))}
      </div>
      <p className="text-[0.8125rem] text-muted-foreground" aria-live="polite">
        Protein, carbs and fat together make about {wholeNumber(fromMacros)}&nbsp;kcal.
      </p>
      <Button type="submit" size="lg" pending={pending}>
        Save targets
      </Button>
    </form>
  );
}
