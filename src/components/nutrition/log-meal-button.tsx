"use client";

import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { logPlannedMeal } from "@/lib/actions/nutrition";
import type { IsoDate } from "@/lib/dates";

/** Adds a planned meal to the diary with one tap. */
export function LogMealButton({
  id,
  name,
  date,
  logged,
}: {
  id: string;
  name: string;
  date: IsoDate;
  logged: boolean;
}) {
  const { run, pending } = useAction();
  if (logged) {
    return (
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sage-soft text-sage-ink">
        <Check className="size-4.5" aria-hidden />
        <span className="sr-only">Logged</span>
      </span>
    );
  }
  return (
    <Button
      variant="soft"
      size="icon-sm"
      className="size-10"
      pending={pending}
      aria-label={`Add ${name} to your diary`}
      onClick={() => run(() => logPlannedMeal(id, date), { success: "Added to your diary" })}
    >
      {pending ? null : <Plus aria-hidden />}
    </Button>
  );
}
