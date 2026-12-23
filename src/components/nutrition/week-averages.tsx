import { Card, CardHeader } from "@/components/ui/card";
import { Stat } from "@/components/dashboard/week-card";
import type { DaySummary, PeriodStats } from "@/lib/data/summary";
import { formatDate, formatRange, type IsoDate } from "@/lib/dates";
import { cn, plural, wholeNumber } from "@/lib/utils";

/** Seven small bars against the daily guide, with averages over the days that were logged. */
export function WeekAverages({
  days,
  stats,
  target,
  date,
}: {
  days: DaySummary[];
  stats: PeriodStats;
  target: number;
  date: IsoDate;
}) {
  const top = Math.max(target * 1.25, ...days.map((day) => day.calories));
  return (
    <Card className="mt-4 lg:mt-5">
      <CardHeader
        title="This week on average"
        description={
          stats.daysLogged > 0
            ? `${formatRange(days[0].day, days[6].day)}, from ${plural(stats.daysLogged, "day")} you logged`
            : "Averages appear after your first logged day"
        }
      />
      <div className="relative mb-2 h-32">
        <div
          className="absolute inset-x-0 border-t border-dashed border-rose/70"
          style={{ bottom: `${(target / top) * 100}%` }}
        >
          <span className="absolute right-0 bottom-0.5 text-[0.6875rem] text-muted-foreground">
            guide {wholeNumber(target)}
          </span>
        </div>
        <ol className="relative grid h-full grid-cols-7 items-end gap-2">
          {days.map((day) => (
            <li key={day.day} className="flex h-full items-end justify-center">
              <span
                className={cn(
                  "w-full max-w-9 rounded-t-lg rounded-b-sm",
                  day.day === date ? "bg-rose" : "bg-petal",
                  day.calories === 0 && "bg-track",
                )}
                style={{ height: `${Math.max(3, (day.calories / top) * 100)}%` }}
              />
              <span className="sr-only">
                {formatDate(day.day, "weekday")}:{" "}
                {day.food_entries > 0 ? `${wholeNumber(day.calories)} kcal` : "nothing logged"}
              </span>
            </li>
          ))}
        </ol>
      </div>
      <div className="mb-5 grid grid-cols-7 gap-2 text-center text-xs text-muted-foreground" aria-hidden>
        {days.map((day) => (
          <span key={day.day} className={cn(day.day === date && "font-bold text-foreground")}>
            {formatDate(day.day, "weekdayShort").slice(0, 2)}
          </span>
        ))}
      </div>
      {stats.daysLogged > 0 ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
          <Stat label="Calories" value={wholeNumber(stats.averageCalories)} unit="kcal" />
          <Stat label="Protein" value={wholeNumber(stats.averageProtein)} unit="g" />
          <Stat label="Carbs" value={wholeNumber(stats.averageCarbs)} unit="g" />
          <Stat label="Fat" value={wholeNumber(stats.averageFat)} unit="g" />
        </dl>
      ) : null}
    </Card>
  );
}
