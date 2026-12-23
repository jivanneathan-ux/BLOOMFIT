import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { HabitFlower } from "@/components/illustrations/flower";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import type { DaySummary, PeriodStats } from "@/lib/data/summary";
import { formatDate, type IsoDate } from "@/lib/dates";
import { cn, plural, wholeNumber } from "@/lib/utils";

export function Stat({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <div>
      <dt className="text-[0.8125rem] text-muted-foreground">{label}</dt>
      <dd>
        <span className="numeral text-[2rem] leading-tight">{value}</span>
        {unit ? <span className="text-sm text-muted-foreground"> {unit}</span> : null}
      </dd>
    </div>
  );
}

export function WeekCard({
  days,
  stats,
  today,
  className,
}: {
  days: DaySummary[];
  stats: PeriodStats;
  today: IsoDate;
  className?: string;
}) {
  return (
    <Card className={cn("bg-linear-to-br from-peach to-card", className)}>
      <CardHeader
        title="Your week"
        description={
          stats.workouts > 0
            ? `${plural(stats.workouts, "workout")} so far. Lovely.`
            : "A fresh page. No rush."
        }
        action={
          <Button asChild variant="ghost" size="icon" aria-label="Weekly summary">
            <Link href="/progress/reports">
              <ChevronRight className="size-5" aria-hidden />
            </Link>
          </Button>
        }
      />
      <ol className="mb-5 grid grid-cols-7 text-center">
        {days.map((day) => (
          <li key={day.day} className="grid justify-items-center gap-1">
            <HabitFlower
              done={day.workouts_completed > 0}
              className={cn("size-8", day.day > today && "opacity-45")}
            />
            <span
              className={cn(
                "text-xs",
                day.day === today ? "font-bold text-foreground" : "text-muted-foreground",
              )}
            >
              {formatDate(day.day, "weekdayShort").slice(0, 2)}
            </span>
            <span className="sr-only">{day.workouts_completed > 0 ? "Workout done" : "No workout"}</span>
          </li>
        ))}
      </ol>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
        <Stat label="Workouts" value={String(stats.workouts)} unit="this week" />
        <Stat label="Habits" value={`${stats.habitPercent}%`} unit="completed" />
        <Stat
          label="Average calories"
          value={stats.daysLogged ? wholeNumber(stats.averageCalories) : "–"}
          unit="kcal"
        />
        <Stat
          label="Average protein"
          value={stats.daysLogged ? wholeNumber(stats.averageProtein) : "–"}
          unit="g"
        />
      </dl>
    </Card>
  );
}
