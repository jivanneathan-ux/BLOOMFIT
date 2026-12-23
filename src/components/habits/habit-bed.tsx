"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { HabitFlower } from "@/components/illustrations/flower";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import type { Habit } from "@/lib/data/wellbeing";
import type { IsoDate } from "@/lib/dates";
import { HabitIcon } from "./habit-icon";
import { useHabitToggle } from "./use-habit-toggle";

const SHOWN = 4;

/** Today's habits as a small flower bed. Each flower opens when it is tapped. */
export function HabitBed({
  habits,
  today,
  className,
}: {
  habits: Habit[];
  today: IsoDate;
  className?: string;
}) {
  const { isDone, toggle } = useHabitToggle(habits);
  const waiting = habits.filter((habit) => !isDone(habit.id, today));
  const done = habits.length - waiting.length;

  if (habits.length === 0) {
    return (
      <Card className={className}>
        <EmptyState
          art={<HabitFlower done className="size-16" />}
          title="Plant your first habit"
          action={
            <Button asChild variant="soft">
              <Link href="/habits">Choose a habit</Link>
            </Button>
          }
        >
          Something small that makes your day softer.
        </EmptyState>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader
        title="Today's habits"
        description={
          waiting.length === 0
            ? "Every flower is open today."
            : `${done} done, ${waiting.length} still budding`
        }
        action={
          <Button asChild variant="ghost" size="icon" aria-label="All habits">
            <Link href="/habits">
              <ChevronRight className="size-5" aria-hidden />
            </Link>
          </Button>
        }
      />
      <div className="mb-3 flex flex-wrap gap-x-1 gap-y-2">
        {habits.map((habit) => {
          const complete = isDone(habit.id, today);
          return (
            <button
              key={habit.id}
              type="button"
              aria-pressed={complete}
              aria-label={habit.name}
              onClick={() => toggle(habit.id, today)}
              className="grid size-[calc((100%-1.75rem)/8)] min-w-9 place-items-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
            >
              <HabitFlower done={complete} className="size-9" />
            </button>
          );
        })}
      </div>
      {waiting.length > 0 ? (
        <ul className="grid gap-1">
          {waiting.slice(0, SHOWN).map((habit) => (
            <li key={habit.id}>
              <button
                type="button"
                onClick={() => toggle(habit.id, today)}
                className="flex min-h-12 w-full items-center gap-3 rounded-xl px-2 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-blush text-rose-ink">
                  <HabitIcon name={habit.icon} className="size-4.5" />
                </span>
                <span className="min-w-0 flex-1 leading-snug">{habit.name}</span>
                <span className="size-6 shrink-0 rounded-full border-2 border-input" aria-hidden />
                <span className="sr-only">Mark as done</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {waiting.length > SHOWN ? (
        <Button asChild variant="link" size="sm" className="mt-2 px-2">
          <Link href="/habits">{waiting.length - SHOWN} more</Link>
        </Button>
      ) : null}
    </Card>
  );
}
