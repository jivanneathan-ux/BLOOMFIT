export interface Guide {
  steps: string[];
  cue: string | null;
  easier: string | null;
}

import { Dumbbell, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ExerciseKind } from "@/lib/workouts";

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

/**
 * When extra weight is earned, in everyday words. Timed and cardio work do not
 * carry a weight to increase, so they get no section.
 */
export function GoingHeavier({ kind }: { kind: ExerciseKind }) {
  if (kind === "timed" || kind === "cardio") return null;
  const assisted = kind === "assisted";
  const bodyweight = kind === "bodyweight";
  const bullets = assisted
    ? [
        "Reach the top number on every set, with tidy form and a rep or two to spare.",
        "Then use a little less help next time — about 2.5 kg less. Doing the same work with less help is getting stronger.",
        "Stay at the same help if your form wobbles or the last rep turns into a grind.",
      ]
    : bodyweight
      ? [
          "Reach the top number on every set, with tidy form and a rep or two to spare.",
          "Then add one or two reps, or make each rep slower. That is the bodyweight version of lifting heavier.",
          "Stay put until the new number feels smooth for a whole session.",
        ]
      : [
          "Reach the top number on every set, with tidy form and one to three reps to spare.",
          "Do that again next workout. Two good sessions in a row is the sign — one good day can be a fluke, two mean the weight suits you now.",
          "Add the smallest jump available: about 1 kg for small muscles, 2.5 kg for bigger ones. Your reps will likely drop towards the low end at first. That is expected while your body catches up.",
          "Stay at the same weight if form breaks down, a set gets missed, or the last rep feels like a grind.",
        ];
  return (
    <section className="mt-4 rounded-xl bg-sage-soft px-4 py-3 text-sm text-sage-ink">
      <h3 className="flex items-center gap-2 font-semibold text-foreground">
        <Dumbbell className="size-4 shrink-0" aria-hidden />
        {assisted
          ? "When to use less help"
          : bodyweight
            ? "When to do a little more"
            : "When to lift heavier"}
      </h3>
      <ul className="mt-2 grid list-disc gap-1.5 pl-5">
        {bullets.map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>
      <p className="mt-2">
        Effort in the muscles is fine. Sharp pain, joint pain, or pain that changes how you move is not — stop
        that exercise and take it easier.
      </p>
    </section>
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
