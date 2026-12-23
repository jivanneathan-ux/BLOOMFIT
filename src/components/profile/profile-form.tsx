"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { useAction } from "@/hooks/use-action";
import { saveProfile } from "@/lib/actions/settings";

export interface ProfileValues {
  display_name: string;
  age: string;
  height_cm: string;
  start_weight_kg: string;
  goal_weight_kg: string;
  workplace: string;
  gym: string;
  lifestyle_note: string;
  primary_goal: string;
  objectives: string[];
  training_days_target: number;
}

type TextKey = Exclude<keyof ProfileValues, "objectives" | "training_days_target">;

export function ProfileForm({ initial }: { initial: ProfileValues }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [objectives, setObjectives] = useState(() => initial.objectives.map((text, id) => ({ id, text })));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  const text = (key: TextKey) => ({
    value: values[key],
    onChange: (event: { target: { value: string } }) =>
      setValues((current) => ({ ...current, [key]: event.target.value })),
  });

  return (
    <form
      noValidate
      className="mx-auto grid max-w-2xl gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const filled = objectives.map((entry) => entry.text).filter((entry) => entry.trim());
        run(() => saveProfile({ ...values, objectives: filled }), {
          success: "Saved",
          onSuccess: () => router.push("/profile"),
          onError: (_, fields) => {
            setErrors(fields ?? {});
            return false;
          },
        });
      }}
    >
      <Card>
        <CardHeader title="About you" description="Everything here is private to you" />
        <div className="grid gap-4">
          <Field label="What should we call you?" error={errors.display_name}>
            <Input {...text("display_name")} maxLength={60} autoComplete="nickname" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Age" error={errors.age}>
              <Input {...text("age")} inputMode="numeric" />
            </Field>
            <Field label="Height" suffix="cm" error={errors.height_cm}>
              <Input {...text("height_cm")} inputMode="decimal" />
            </Field>
          </div>
          <Field label="Work" error={errors.workplace}>
            <Input {...text("workplace")} maxLength={160} />
          </Field>
          <Field label="Gym" error={errors.gym}>
            <Input {...text("gym")} maxLength={160} />
          </Field>
          <Field label="Your days" optional error={errors.lifestyle_note}>
            <Textarea
              {...text("lifestyle_note")}
              maxLength={300}
              placeholder="Mostly sitting, a walk at lunch"
            />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Your direction" description="Change this whenever it stops feeling right" />
        <div className="grid gap-4">
          <Field label="Main goal" error={errors.primary_goal}>
            <Input {...text("primary_goal")} maxLength={200} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Starting weight" suffix="kg" error={errors.start_weight_kg}>
              <Input {...text("start_weight_kg")} inputMode="decimal" />
            </Field>
            <Field label="One day, maybe" suffix="kg" error={errors.goal_weight_kg}>
              <Input {...text("goal_weight_kg")} inputMode="decimal" />
            </Field>
          </div>
          <p className="-mt-2 text-[0.8125rem] text-muted-foreground">
            A longer-term direction, not a deadline. Leave it empty if you&apos;d rather not have a number.
          </p>
          <div className="grid gap-2">
            <p className="text-[0.8125rem] font-semibold">Training days in a week</p>
            <Segmented
              label="Training days in a week"
              value={String(values.training_days_target)}
              onChange={(value) =>
                setValues((current) => ({ ...current, training_days_target: Number(value) }))
              }
              options={["1", "2", "3", "4", "5", "6"].map((value) => ({ value, label: value }))}
            />
            <p className="text-[0.8125rem] text-muted-foreground">
              Rest is part of the plan. Fewer days in a tired week is a good choice.
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="What matters to you" />
        <ul className="grid gap-2">
          {objectives.map((entry, index) => (
            <li key={entry.id} className="flex items-center gap-1">
              <Input
                aria-label={`Objective ${index + 1}`}
                value={entry.text}
                maxLength={160}
                aria-invalid={errors[`objectives.${index}`] ? true : undefined}
                onChange={(event) =>
                  setObjectives((current) =>
                    current.map((item) =>
                      item.id === entry.id ? { ...item, text: event.target.value } : item,
                    ),
                  )
                }
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove objective ${index + 1}`}
                onClick={() => setObjectives((current) => current.filter((item) => item.id !== entry.id))}
              >
                <X className="size-4.5" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
        {objectives.length < 12 ? (
          <Button
            variant="soft"
            size="sm"
            className="mt-3"
            onClick={() =>
              setObjectives((current) => [
                ...current,
                { id: Math.max(-1, ...current.map((item) => item.id)) + 1, text: "" },
              ])
            }
          >
            <Plus aria-hidden /> Add one
          </Button>
        ) : null}
      </Card>

      <Button type="submit" size="lg" pending={pending}>
        Save changes
      </Button>
    </form>
  );
}
