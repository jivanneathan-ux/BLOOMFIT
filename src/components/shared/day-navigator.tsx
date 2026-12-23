"use client";

import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { addDays, formatDate, isIsoDate, relativeDay, type IsoDate } from "@/lib/dates";

/** Previous day, next day, and a native date picker behind the label. */
export function DayNavigator({
  date,
  today,
  basePath,
  max,
}: {
  date: IsoDate;
  today: IsoDate;
  basePath: string;
  max?: IsoDate;
}) {
  const router = useRouter();
  const href = (day: IsoDate) => (day === today ? basePath : `${basePath}?date=${day}`);
  const atEnd = max !== undefined && date >= max;
  const label = relativeDay(date, today);
  return (
    <div className="mb-4 flex items-center justify-between gap-2 rounded-full border border-border/70 bg-card p-1 shadow-card">
      <Button asChild variant="ghost" size="icon">
        <Link href={href(addDays(date, -1))} aria-label="Previous day" scroll={false}>
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
      </Button>
      <label className="relative min-w-0 flex-1 cursor-pointer rounded-full py-1.5 text-center focus-within:ring-4 focus-within:ring-ring/35">
        <span className="font-semibold">{label}</span>
        {label === formatDate(date, "medium") ? null : (
          <span className="text-muted-foreground"> {formatDate(date, "medium")}</span>
        )}
        <input
          type="date"
          aria-label="Choose a day"
          value={date}
          max={max}
          onChange={(event) => {
            if (isIsoDate(event.target.value)) router.push(href(event.target.value), { scroll: false });
          }}
          onClick={(event) => event.currentTarget.showPicker?.()}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </label>
      {atEnd ? (
        <Button variant="ghost" size="icon" disabled aria-label="Next day">
          <ChevronRight className="size-5" aria-hidden />
        </Button>
      ) : (
        <Button asChild variant="ghost" size="icon">
          <Link href={href(addDays(date, 1))} aria-label="Next day" scroll={false}>
            <ChevronRight className="size-5" aria-hidden />
          </Link>
        </Button>
      )}
    </div>
  );
}
