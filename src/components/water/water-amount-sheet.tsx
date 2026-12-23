"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { wholeNumber } from "@/lib/utils";
import { fieldErrors } from "@/lib/validation/common";
import { waterAmount } from "@/lib/validation/schemas";

const IDEAS = [
  { amount: 150, label: "Teacup" },
  { amount: 330, label: "Can" },
  { amount: 600, label: "Bottle" },
  { amount: 1000, label: "Big bottle" },
];

export function WaterAmountSheet({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (amount: number) => void;
}) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();

  const submit = (input: number | string) => {
    const parsed = waterAmount.safeParse(input);
    if (!parsed.success) {
      setError(fieldErrors(parsed.error).form);
      return;
    }
    onAdd(parsed.data);
    setValue("");
    setError(undefined);
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange} title="How much did you drink?">
      <div className="grid grid-cols-2 gap-2.5">
        {IDEAS.map(({ amount, label }) => (
          <Button
            key={amount}
            variant="lavender"
            className="h-14 flex-col gap-0 rounded-xl leading-tight"
            onClick={() => submit(amount)}
          >
            <span>{wholeNumber(amount)} ml</span>
            <span className="text-xs font-normal">{label}</span>
          </Button>
        ))}
      </div>
      <form
        className="mt-5 grid gap-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submit(value);
        }}
      >
        <Field label="Another amount" suffix="ml" error={error}>
          <Input
            inputMode="numeric"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="400"
          />
        </Field>
        <Button type="submit" size="lg">
          Add water
        </Button>
      </form>
    </Sheet>
  );
}
