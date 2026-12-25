export interface Guide {
  steps: string[];
  cue: string | null;
  easier: string | null;
}

import { Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Busy machine? One tap swaps this exercise for a similar one, just for today. */
export function SwapSection({
  options,
  pending,
  onSwap,
}: {
  options: { key: string; name: string; equipment: string }[];
  pending: boolean;
  onSwap: (key: string) => void;
}) {
  if (options.length === 0) return null;
  return (
    <div className="grid gap-2">
      <p className="font-semibold">Machine busy? Try instead</p>
      <div className="grid gap-2">
        {options.map((option) => (
          <Button
            key={option.key}
            variant="lavender"
            className="w-full justify-start"
            pending={pending}
            disabled={pending}
            onClick={() => onSwap(option.key)}
          >
            <Repeat aria-hidden />
            <span className="min-w-0 flex-1 text-left">
              <span className="block truncate">{option.name}</span>
              <span className="block truncate text-xs font-normal opacity-80">{option.equipment}</span>
            </span>
          </Button>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Same muscles, same sets and reps. Only today&apos;s workout changes, not your plan.
      </p>
    </div>
  );
}

/** Numbered steps, one thing to feel and a gentler version. */
export function ExerciseGuideText({ guide }: { guide: Guide }) {
  return (
    <div className="grid gap-4">
      {guide.steps.length > 0 ? (
        <ol className="grid gap-3">
          {guide.steps.map((step, index) => (
            <li key={index} className="flex gap-3">
              <span className="numeral grid size-8 shrink-0 place-items-center rounded-full bg-blush text-lg text-rose-ink">
                {index + 1}
              </span>
              <span className="pt-1">{step}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-muted-foreground">No steps written yet. You can add your own in your plan.</p>
      )}
      {guide.cue ? (
        <p className="rounded-xl bg-lavender px-4 py-3 text-sm text-accent-foreground">
          <span className="block font-semibold">Feel it</span>
          {guide.cue}
        </p>
      ) : null}
      {guide.easier ? (
        <p className="rounded-xl bg-peach px-4 py-3 text-sm">
          <span className="block font-semibold text-peach-ink">On a softer day</span>
          {guide.easier}
        </p>
      ) : null}
    </div>
  );
}
