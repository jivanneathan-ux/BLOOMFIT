"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { useAction } from "@/hooks/use-action";
import { saveBudgets } from "@/lib/actions/settings";
import { compactNumber } from "@/lib/utils";

const FIELDS = [
  { key: "breakfast_budget", label: "Breakfast" },
  { key: "lunch_budget", label: "Lunch" },
  { key: "dinner_budget", label: "Dinner" },
  { key: "daily_budget", label: "A day" },
  { key: "weekly_budget", label: "A week" },
] as const;
type Budgets = Record<(typeof FIELDS)[number]["key"], number>;
type Key = keyof Budgets;

const amount = (value: string) => Number(value.trim().replace(",", ".")) || 0;

export function BudgetCard({ budgets }: { budgets: Budgets }) {
  const saved = Object.fromEntries(FIELDS.map(({ key }) => [key, String(budgets[key])])) as Record<
    Key,
    string
  >;
  const [values, setValues] = useState(saved);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  const changed = FIELDS.some(({ key }) => values[key] !== saved[key]);
  const meals = amount(values.breakfast_budget) + amount(values.lunch_budget) + amount(values.dinner_budget);
  const suggested = { daily_budget: String(meals), weekly_budget: String(meals * 7) };
  const fits = amount(values.daily_budget) === meals && amount(values.weekly_budget) === meals * 7;

  return (
    <Card>
      <CardHeader title="Meal budget" description="In ringgit, for your meal planner" />
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => saveBudgets(values), {
            success: "Budget saved",
            onSuccess: () => setErrors({}),
            onError: (_, fields) => {
              setErrors(fields ?? {});
              return Boolean(fields);
            },
          });
        }}
      >
        <div className="grid grid-cols-6 gap-3">
          {FIELDS.map(({ key, label }, index) => (
            <Field
              key={key}
              label={label}
              error={errors[key]}
              className={index < 3 ? "col-span-2" : "col-span-3"}
            >
              <Input
                inputMode="decimal"
                value={values[key]}
                onChange={(event) => setValues((current) => ({ ...current, [key]: event.target.value }))}
              />
            </Field>
          ))}
        </div>
        {fits || meals === 0 ? null : (
          <Button
            variant="soft"
            size="sm"
            className="justify-self-start"
            onClick={() => setValues((current) => ({ ...current, ...suggested }))}
          >
            Use RM{compactNumber(meals, 2)} a day and RM{compactNumber(meals * 7, 2)} a week
          </Button>
        )}
        <Button type="submit" pending={pending} disabled={!changed}>
          Save budget
        </Button>
      </form>
    </Card>
  );
}
