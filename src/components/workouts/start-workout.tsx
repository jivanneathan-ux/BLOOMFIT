"use client";

import { useState, type ComponentProps } from "react";
import { Leaf, Moon, Play, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { startWorkout } from "@/lib/actions/workouts";
import type { Readiness } from "@/lib/workouts";
import { cn } from "@/lib/utils";

const FEELINGS: { value: Readiness; icon: typeof Sun; title: string; note: string; tone: string }[] = [
  {
    value: "good",
    icon: Sun,
    title: "I feel good",
    note: "The full plan, with one to three reps to spare",
    tone: "bg-peach text-peach-ink",
  },
  {
    value: "tired",
    icon: Moon,
    title: "A bit tired",
    note: "One set less each and a little more rest",
    tone: "bg-lavender text-lavender-ink",
  },
  {
    value: "sore",
    icon: Leaf,
    title: "Still sore",
    note: "Fewer sets and lighter weights",
    tone: "bg-sage-soft text-sage-ink",
  },
];

/** Asks how she feels first. The answer shapes today's session, not the programme. */
export function StartWorkoutButton({
  planId,
  title,
  label = "Start workout",
  ...button
}: { planId: string; title: string; label?: string } & Pick<
  ComponentProps<typeof Button>,
  "className" | "variant" | "size"
>) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<Readiness | null>(null);
  const { run, pending } = useAction();

  const start = (feeling: Readiness) => {
    setChosen(feeling);
    run(() => startWorkout(planId, feeling));
  };

  return (
    <>
      <Button {...button} onClick={() => setOpen(true)}>
        <Play className="fill-current" aria-hidden /> {label}
      </Button>
      <Sheet open={open} onOpenChange={setOpen} title="How do you feel today?" description={title}>
        <ul className="grid gap-2.5">
          {FEELINGS.map(({ value, icon: Icon, title: feeling, note, tone }) => (
            <li key={value}>
              <button
                type="button"
                disabled={pending}
                onClick={() => start(value)}
                className={cn(
                  "flex w-full items-center gap-4 rounded-2xl border border-border bg-card p-4 text-left shadow-card transition-[transform,opacity] duration-200 ease-petal outline-none focus-visible:ring-4 focus-visible:ring-ring/35 active:scale-[0.98]",
                  pending && chosen !== value && "opacity-50",
                )}
              >
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-full", tone)}>
                  <Icon
                    className={cn("size-5.5", pending && chosen === value && "animate-pulse")}
                    strokeWidth={1.8}
                    aria-hidden
                  />
                </span>
                <span>
                  <span className="block font-semibold">{feeling}</span>
                  <span className="block text-[0.8125rem] text-muted-foreground">{note}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-center text-[0.8125rem] text-muted-foreground">
          Whatever you choose counts in full.
        </p>
      </Sheet>
    </>
  );
}
