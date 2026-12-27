"use client";

import { useOptimistic, useState } from "react";
import { ToggleGroup } from "radix-ui";
import { ChevronRight, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { saveReminder } from "@/lib/actions/settings";
import { daysLabel, REMINDER_INFO, timeLabel, type Reminder } from "@/lib/reminders";

const DAYS = [
  { value: "1", label: "Mo", name: "Monday" },
  { value: "2", label: "Tu", name: "Tuesday" },
  { value: "3", label: "We", name: "Wednesday" },
  { value: "4", label: "Th", name: "Thursday" },
  { value: "5", label: "Fr", name: "Friday" },
  { value: "6", label: "Sa", name: "Saturday" },
  { value: "7", label: "Su", name: "Sunday" },
];

export function ReminderList({ reminders: saved }: { reminders: Reminder[] }) {
  const { run } = useAction();
  const [reminders, change] = useOptimistic(saved, (current, next: Reminder) =>
    current.map((entry) => (entry.kind === next.kind ? next : entry)),
  );
  const [editing, setEditing] = useState<{ open: boolean; reminder: Reminder | null; run: number }>({
    open: false,
    reminder: null,
    run: 0,
  });
  const save = (next: Reminder, onSuccess?: () => void) =>
    run(
      () => {
        change(next);
        return saveReminder(next);
      },
      { onSuccess },
    );

  return (
    <>
      <ul className="mt-3 divide-y divide-border">
        {reminders.map((reminder) => {
          const { label, hint } = REMINDER_INFO[reminder.kind];
          const timed = reminder.kind !== "new_note" && reminder.kind !== "post_workout";
          const when =
            timed && reminder.times.length > 0
              ? `${reminder.times.map(timeLabel).join(", ")}. ${daysLabel(reminder.days)}`
              : hint;
          return (
            <li key={reminder.kind} className="flex items-center gap-2 py-1.5">
              {timed ? (
                <button
                  type="button"
                  onClick={() => setEditing((current) => ({ open: true, reminder, run: current.run + 1 }))}
                  className="flex min-h-14 min-w-0 flex-1 items-center gap-2 rounded-xl text-left outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{label}</span>
                    <span className="block text-[0.8125rem] text-muted-foreground">{when}</span>
                    <span className="sr-only">. Change the times</span>
                  </span>
                  <ChevronRight className="size-4.5 shrink-0 text-muted-foreground" aria-hidden />
                </button>
              ) : (
                <span className="flex min-h-14 min-w-0 flex-1 flex-col justify-center">
                  <span className="font-semibold">{label}</span>
                  <span className="text-[0.8125rem] text-muted-foreground">{when}</span>
                </span>
              )}
              <Switch
                checked={reminder.is_enabled}
                aria-label={label}
                onCheckedChange={(is_enabled) => save({ ...reminder, is_enabled })}
              />
            </li>
          );
        })}
      </ul>
      <Sheet
        open={editing.open}
        onOpenChange={(open) => setEditing((current) => ({ ...current, open }))}
        title={editing.reminder ? REMINDER_INFO[editing.reminder.kind].label : "Reminder"}
        description={editing.reminder ? REMINDER_INFO[editing.reminder.kind].hint : undefined}
      >
        {editing.reminder ? (
          <ReminderForm
            key={editing.run}
            reminder={editing.reminder}
            onSave={(next) => save(next, () => setEditing((current) => ({ ...current, open: false })))}
          />
        ) : null}
      </Sheet>
    </>
  );
}

function ReminderForm({ reminder, onSave }: { reminder: Reminder; onSave: (next: Reminder) => void }) {
  const [times, setTimes] = useState(() =>
    (reminder.times.length > 0 ? reminder.times : ["09:00"]).map((value, id) => ({ id, value })),
  );
  const [days, setDays] = useState(() => reminder.days.map(String));
  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSave({
          ...reminder,
          is_enabled: true,
          times: times.map((time) => time.value).filter(Boolean),
          days: days.map(Number),
        });
      }}
    >
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-[0.8125rem] font-semibold">Times</legend>
        {times.map((time, index) => (
          <div key={time.id} className="flex items-center gap-1">
            <Input
              type="time"
              aria-label={`Time ${index + 1}`}
              value={time.value}
              onChange={(event) =>
                setTimes((current) =>
                  current.map((entry) =>
                    entry.id === time.id ? { ...entry, value: event.target.value } : entry,
                  ),
                )
              }
            />
            {times.length > 1 ? (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remove time ${index + 1}`}
                onClick={() => setTimes((current) => current.filter((entry) => entry.id !== time.id))}
              >
                <X className="size-4.5" aria-hidden />
              </Button>
            ) : null}
          </div>
        ))}
        {times.length < 8 ? (
          <Button
            variant="soft"
            size="sm"
            className="justify-self-start"
            onClick={() =>
              setTimes((current) => [
                ...current,
                { id: Math.max(...current.map((entry) => entry.id)) + 1, value: "12:00" },
              ])
            }
          >
            <Plus aria-hidden /> Another time
          </Button>
        ) : null}
      </fieldset>
      <div className="grid gap-2">
        <p id="reminder-days" className="text-[0.8125rem] font-semibold">
          Days
        </p>
        <ToggleGroup.Root
          type="multiple"
          value={days}
          onValueChange={(next) => (next.length > 0 ? setDays(next) : null)}
          aria-labelledby="reminder-days"
          className="grid grid-cols-7 gap-1.5"
        >
          {DAYS.map(({ value, label, name }) => (
            <ToggleGroup.Item
              key={value}
              value={value}
              className="grid aspect-square place-items-center rounded-full bg-muted text-[0.8125rem] font-semibold text-muted-foreground transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/35 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
            >
              <span className="sr-only">{name}</span>
              <span aria-hidden>{label}</span>
            </ToggleGroup.Item>
          ))}
        </ToggleGroup.Root>
      </div>
      <Button type="submit" size="lg">
        Save and switch on
      </Button>
    </form>
  );
}
