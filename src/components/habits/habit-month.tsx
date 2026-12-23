import { HabitFlower } from "@/components/illustrations/flower";
import { Card, CardHeader } from "@/components/ui/card";
import type { Habit } from "@/lib/data/wellbeing";
import { addDays, formatDate, startOfWeek, type IsoDate } from "@/lib/dates";
import { percent, plural } from "@/lib/utils";

const WEEKS = 6;

/** Six weeks as a flower field. The more habits on a day, the fuller its flower. */
export function HabitMonth({ habits, today }: { habits: Habit[]; today: IsoDate }) {
  const active = habits.filter((habit) => habit.is_active);
  const counts = new Map<IsoDate, number>();
  for (const habit of active) for (const day of habit.days) counts.set(day, (counts.get(day) ?? 0) + 1);
  const first = addDays(startOfWeek(today), -7 * (WEEKS - 1));
  const days = Array.from({ length: WEEKS * 7 }, (_, index) => addDays(first, index));
  const blooming = days.filter((day) => (counts.get(day) ?? 0) > 0).length;

  return (
    <Card>
      <CardHeader
        title="Your flower field"
        description={
          blooming > 0
            ? `${plural(blooming, "day")} with flowers in six weeks`
            : "Six weeks, waiting for their first flowers"
        }
      />
      <div className="grid grid-cols-7 gap-y-1.5 text-center">
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((day) => (
          <span key={day} className="text-[0.6875rem] text-muted-foreground" aria-hidden>
            {day}
          </span>
        ))}
        {days.map((day) => {
          const done = counts.get(day) ?? 0;
          const share = percent(done, active.length);
          return (
            <span
              key={day}
              role="img"
              aria-label={
                day > today ? undefined : `${formatDate(day, "medium")}, ${done} of ${active.length}`
              }
              aria-hidden={day > today || undefined}
              className="grid h-10 place-items-center"
            >
              {day > today ? null : done > 0 ? (
                <span
                  style={{ opacity: 0.45 + share * 0.0055, transform: `scale(${0.62 + share * 0.0038})` }}
                >
                  <HabitFlower done className="size-10" />
                </span>
              ) : (
                <span className="size-1.5 rounded-full bg-foreground/15" />
              )}
            </span>
          );
        })}
      </div>
    </Card>
  );
}
