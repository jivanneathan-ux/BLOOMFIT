import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WeekNavigator } from "@/components/shared/week-navigator";
import { addMonths, formatDate, startOfMonth, type IsoDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export type ReportView = "week" | "month";

const BASE = "/progress/reports";

/** Week or month, and the arrows to move through them. */
export function ReportSwitch({ view, date, today }: { view: ReportView; date: IsoDate; today: IsoDate }) {
  const thisMonth = startOfMonth(today);
  const monthHref = (month: IsoDate) =>
    month === thisMonth ? `${BASE}?view=month` : `${BASE}?view=month&date=${month}`;
  const month = startOfMonth(date);
  return (
    <>
      <div className="mb-3 flex justify-center gap-1">
        {(["week", "month"] as const).map((value) => (
          <Link
            key={value}
            href={value === "week" ? BASE : `${BASE}?view=month`}
            scroll={false}
            aria-current={value === view ? "true" : undefined}
            className={cn(
              "rounded-full px-5 py-2 text-sm font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/35",
              value === view
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-foreground/6",
            )}
          >
            {value === "week" ? "Weekly" : "Monthly"}
          </Link>
        ))}
      </div>
      {view === "week" ? (
        <WeekNavigator week={date} today={today} basePath={BASE} param="date" noFuture />
      ) : (
        <div className="mb-3 flex items-center justify-between gap-2">
          <Button asChild variant="ghost" size="icon" className="-ml-2">
            <Link href={monthHref(addMonths(month, -1))} aria-label="Previous month" scroll={false}>
              <ChevronLeft className="size-5" aria-hidden />
            </Link>
          </Button>
          <p className="font-semibold">{formatDate(month, "month")}</p>
          {month >= thisMonth ? (
            <Button variant="ghost" size="icon" className="-mr-2" disabled aria-label="Next month">
              <ChevronRight className="size-5" aria-hidden />
            </Button>
          ) : (
            <Button asChild variant="ghost" size="icon" className="-mr-2">
              <Link href={monthHref(addMonths(month, 1))} aria-label="Next month" scroll={false}>
                <ChevronRight className="size-5" aria-hidden />
              </Link>
            </Button>
          )}
        </div>
      )}
    </>
  );
}
