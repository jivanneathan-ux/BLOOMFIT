"use client";

import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { round } from "@/lib/utils";
import { readNumber } from "./food-draft";

export function ServingsStepper({
  value,
  onChange,
  label,
  error,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  error?: string;
}) {
  const amount = readNumber(value);
  const step = (change: number) => onChange(String(Math.max(0.25, round(amount + change, 2))));
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <Label htmlFor="servings">Servings</Label>
          <p className="line-clamp-2 text-[0.8125rem] leading-snug text-muted-foreground">{label}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="soft"
            size="icon"
            aria-label="Fewer servings"
            onClick={() => step(amount > 1 ? -0.5 : -0.25)}
          >
            <Minus aria-hidden />
          </Button>
          <Input
            id="servings"
            inputMode="decimal"
            autoComplete="off"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            aria-invalid={error ? true : undefined}
            className="w-18 px-1 text-center font-semibold"
          />
          <Button
            variant="soft"
            size="icon"
            aria-label="More servings"
            onClick={() => step(amount >= 1 ? 0.5 : 0.25)}
          >
            <Plus aria-hidden />
          </Button>
        </div>
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-[0.8125rem] font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
