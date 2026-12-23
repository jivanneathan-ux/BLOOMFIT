import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/card";
import { formatDate, type IsoDate } from "@/lib/dates";
import { cn, percent, plural, wholeNumber } from "@/lib/utils";

/** The last two weeks as small columns. Tapping one opens that day. */
export function WaterHistory({
  days,
  goal,
  today,
  chosen,
}: {
  days: { day: IsoDate; water_ml: number }[];
  goal: number;
  today: IsoDate;
  chosen: IsoDate;
}) {
  const reached = days.filter((day) => day.water_ml >= goal).length;
  const logged = days.filter((day) => day.water_ml > 0);
  const average = logged.length > 0 ? logged.reduce((sum, day) => sum + day.water_ml, 0) / logged.length : 0;
  return (
    <Card>
      <CardHeader
        title="The last two weeks"
        description={
          logged.length > 0
            ? `About ${wholeNumber(average)} ml on the days you logged, goal reached on ${plural(reached, "day")}`
            : "Your days will fill up here"
        }
      />
      <ol className="flex h-36 items-stretch gap-1.5">
        {days.map(({ day, water_ml }) => (
          <li key={day} className="min-w-0 flex-1">
            <Link
              href={day === today ? "/water" : `/water?date=${day}`}
              scroll={false}
              aria-current={day === chosen ? "date" : undefined}
              className="flex h-full flex-col items-center gap-1.5 rounded-lg outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
            >
              <span
                className={cn(
                  "flex w-full flex-1 items-end overflow-hidden rounded-full bg-lavender/70",
                  day === chosen && "ring-2 ring-lavender-deep ring-offset-2 ring-offset-card",
                )}
              >
                <span
                  className={cn(
                    "w-full rounded-full",
                    water_ml >= goal ? "bg-lavender-deep" : "bg-lavender-deep/55",
                  )}
                  style={{ height: `${percent(water_ml, goal)}%` }}
                />
              </span>
              <span className="sr-only">
                {formatDate(day, "full")}, {wholeNumber(water_ml)} millilitres
              </span>
              <span
                className={cn("text-[0.6875rem]", day === today ? "font-bold" : "text-muted-foreground")}
                aria-hidden
              >
                {formatDate(day, "dayNumber")}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}
