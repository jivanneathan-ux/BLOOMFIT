"use client";

import { useState } from "react";
import { MoreHorizontal, Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { HabitFlower } from "@/components/illustrations/flower";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/confirm";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { ProgressRing } from "@/components/ui/progress";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { deleteHabit, setHabitActive } from "@/lib/actions/wellbeing";
import type { Habit, HabitDefinition } from "@/lib/data/wellbeing";
import { formatDate, type IsoDate } from "@/lib/dates";
import { habitPercent } from "@/lib/habits";
import { cn, plural } from "@/lib/utils";
import { HabitForm } from "./habit-form";
import { HabitIcon } from "./habit-icon";
import { useHabitToggle } from "./use-habit-toggle";

function weekWords(share: number, isThisWeek: boolean) {
  if (share >= 80) return "Your garden is glowing.";
  if (share >= 45) return "So many flowers opened.";
  if (share > 0) return "Every flower counts, however few.";
  return isThisWeek ? "A fresh bed, ready for its first flower." : "A resting week. Gardens need those too.";
}

/** Every habit with seven flowers, one for each day. */
export function HabitWeek({ habits, week, today }: { habits: Habit[]; week: IsoDate[]; today: IsoDate }) {
  const active = habits.filter((habit) => habit.is_active);
  const paused = habits.filter((habit) => !habit.is_active);
  const { isDone, toggle } = useHabitToggle(habits);
  const { run } = useAction();
  const confirm = useConfirm();
  const [form, setForm] = useState<{ open: boolean; habit: HabitDefinition | null }>({
    open: false,
    habit: null,
  });

  const reachable = week.filter((day) => day <= today);
  const isThisWeek = week.includes(today);
  const done = active.reduce(
    (sum, habit) => sum + reachable.filter((day) => isDone(habit.id, day)).length,
    0,
  );
  const share = habitPercent(done, active.length, reachable.length);
  const doneToday = active.filter((habit) => isDone(habit.id, today)).length;

  const remove = async (habit: Habit) => {
    const sure = await confirm({
      title: `Delete ${habit.name}?`,
      description: "Its flowers disappear from your history. Pausing keeps them.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (sure) run(() => deleteHabit(habit.id), { success: "Deleted" });
  };

  return (
    <>
      <Card className="mb-4 bg-linear-to-br from-card to-blush">
        <div className="flex items-center gap-5">
          <ProgressRing value={share} max={100} label="Habits this week" size={104} stroke={11}>
            <span className="numeral text-[1.9rem]">{share}%</span>
          </ProgressRing>
          <div className="min-w-0">
            <h2 className="text-[1.45rem] leading-tight">{weekWords(share, isThisWeek)}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {plural(done, "flower")} {isThisWeek ? "this week" : "that week"}
              {isThisWeek && active.length > 0 ? `, ${doneToday} of ${active.length} today` : ""}
            </p>
          </div>
        </div>
      </Card>

      {active.length > 0 ? (
        <Card className="px-4 py-2 sm:px-6">
          <ul className="divide-y divide-border">
            {active.map((habit) => (
              <li key={habit.id} className="py-3.5">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blush text-rose-ink">
                    <HabitIcon name={habit.icon} className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-sans text-base leading-snug font-semibold tracking-normal">
                      {habit.name}
                    </h3>
                    {habit.streak > 1 ? (
                      <p className="text-[0.8125rem] text-muted-foreground">{habit.streak} days in a row</p>
                    ) : null}
                  </div>
                  <Menu>
                    <MenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="-mr-2"
                        aria-label={`Options for ${habit.name}`}
                      >
                        <MoreHorizontal className="size-5" aria-hidden />
                      </Button>
                    </MenuTrigger>
                    <MenuContent>
                      <MenuItem onSelect={() => setForm({ open: true, habit })}>
                        <Pencil aria-hidden /> Edit
                      </MenuItem>
                      <MenuItem
                        onSelect={() =>
                          run(() => setHabitActive(habit.id, false), {
                            success: "Paused. Its flowers are safe.",
                          })
                        }
                      >
                        <Pause aria-hidden /> Pause
                      </MenuItem>
                      <MenuItem danger onSelect={() => void remove(habit)}>
                        <Trash2 aria-hidden /> Delete
                      </MenuItem>
                    </MenuContent>
                  </Menu>
                </div>
                <div className="mt-1.5 grid grid-cols-7">
                  {week.map((day) => {
                    const complete = isDone(habit.id, day);
                    const later = day > today;
                    return (
                      <button
                        key={day}
                        type="button"
                        disabled={later}
                        aria-pressed={complete}
                        onClick={() => toggle(habit.id, day)}
                        className={cn(
                          "grid justify-items-center gap-0.5 rounded-xl py-1.5 outline-none focus-visible:ring-4 focus-visible:ring-ring/35 disabled:opacity-35",
                          day === today && "bg-blush/70",
                        )}
                      >
                        <span className="sr-only">
                          {habit.name}, {formatDate(day, "full")}
                        </span>
                        <HabitFlower done={complete} className="size-8" />
                        <span
                          className={cn(
                            "text-[0.6875rem]",
                            day === today ? "font-bold" : "text-muted-foreground",
                          )}
                          aria-hidden
                        >
                          {formatDate(day, "weekdayShort").slice(0, 2)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <Card>
          <EmptyState art={<HabitFlower done className="size-16" />} title="Plant your first habit">
            Something small that makes your day softer.
          </EmptyState>
        </Card>
      )}

      <Button
        variant="soft"
        size="lg"
        className="mt-4 w-full"
        onClick={() => setForm({ open: true, habit: null })}
      >
        <Plus aria-hidden /> Add a habit
      </Button>

      {paused.length > 0 ? (
        <Card className="mt-4">
          <CardHeader title="Resting" description="Paused habits keep their flowers" className="mb-2" />
          <ul>
            {paused.map((habit) => (
              <li key={habit.id} className="flex items-center gap-3 py-1.5">
                <HabitIcon name={habit.icon} className="size-5 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{habit.name}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => run(() => setHabitActive(habit.id, true), { success: "Welcome back" })}
                >
                  <Play aria-hidden /> Resume
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="-mr-2 text-muted-foreground"
                  aria-label={`Delete ${habit.name}`}
                  onClick={() => void remove(habit)}
                >
                  <Trash2 className="size-4.5" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Sheet
        open={form.open}
        onOpenChange={(open) => setForm((current) => ({ ...current, open }))}
        title={form.habit ? "Edit habit" : "A new habit"}
      >
        <HabitForm
          key={form.habit?.id ?? "new"}
          habit={form.habit}
          taken={habits.map((habit) => habit.name)}
          onDone={() => setForm((current) => ({ ...current, open: false }))}
        />
      </Sheet>
    </>
  );
}
