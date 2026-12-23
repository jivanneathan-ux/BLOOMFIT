import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { addDays, formatRange, startOfWeek, type IsoDate } from "@/lib/dates";

export function WeekNavigator({
  week,
  today,
  basePath,
  param = "week",
  noFuture = false,
}: {
  week: IsoDate;
  today: IsoDate;
  basePath: string;
  param?: string;
  noFuture?: boolean;
}) {
  const monday = startOfWeek(week);
  const current = startOfWeek(today);
  const separator = basePath.includes("?") ? "&" : "?";
  const href = (date: IsoDate) => (date === current ? basePath : `${basePath}${separator}${param}=${date}`);
  const name =
    monday === current
      ? "This week"
      : monday === addDays(current, 7)
        ? "Next week"
        : monday === addDays(current, -7)
          ? "Last week"
          : null;
  const atEnd = noFuture && monday >= current;
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <Button asChild variant="ghost" size="icon" className="-ml-2">
        <Link href={href(addDays(monday, -7))} aria-label="Previous week" scroll={false}>
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
      </Button>
      <p className="text-center">
        {name ? <span className="font-semibold">{name} </span> : null}
        <span className={name ? "text-muted-foreground" : "font-semibold"}>
          {formatRange(monday, addDays(monday, 6))}
        </span>
      </p>
      {atEnd ? (
        <Button variant="ghost" size="icon" className="-mr-2" disabled aria-label="Next week">
          <ChevronRight className="size-5" aria-hidden />
        </Button>
      ) : (
        <Button asChild variant="ghost" size="icon" className="-mr-2">
          <Link href={href(addDays(monday, 7))} aria-label="Next week" scroll={false}>
            <ChevronRight className="size-5" aria-hidden />
          </Link>
        </Button>
      )}
    </div>
  );
}
