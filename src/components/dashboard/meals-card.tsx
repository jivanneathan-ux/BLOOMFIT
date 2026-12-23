import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { MealArt } from "@/components/illustrations/meal-art";
import { LogMealButton } from "@/components/nutrition/log-meal-button";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import type { DiaryEntry, PlannedMeal } from "@/lib/data/nutrition";
import type { IsoDate } from "@/lib/dates";
import { MEAL_LABELS, MEAL_SLOTS } from "@/lib/nutrition";
import { wholeNumber } from "@/lib/utils";

/** Each meal of the day: what was eaten, or what is planned and still to come. */
export function MealsCard({
  entries,
  planned,
  today,
  className,
}: {
  entries: DiaryEntry[];
  planned: PlannedMeal[];
  today: IsoDate;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader
        title="Today's meals"
        action={
          <Button asChild variant="ghost" size="icon" aria-label="Food diary">
            <Link href="/nutrition">
              <ChevronRight className="size-5" aria-hidden />
            </Link>
          </Button>
        }
      />
      <ul className="-mx-1 grid gap-1">
        {MEAL_SLOTS.map((slot) => {
          const eaten = entries.filter((entry) => entry.meal_type === slot);
          const plan = planned.find((meal) => meal.meal_type === slot && !meal.logged);
          const calories = eaten.reduce((sum, entry) => sum + entry.total.calories, 0);
          const picture = eaten.length > 0 ? eaten[0].image_key : (plan?.image_key ?? null);
          return (
            <li key={slot} className="flex items-center gap-3.5 rounded-xl px-1 py-1.5">
              <MealArt imageKey={picture} className="size-16" sizes="64px" />
              <div className="min-w-0 flex-1">
                <p className="text-[0.8125rem] font-semibold text-rose-ink">{MEAL_LABELS[slot]}</p>
                {eaten.length > 0 ? (
                  <>
                    <p className="line-clamp-2 leading-snug font-semibold">
                      {eaten.map((entry) => entry.name).join(", ")}
                    </p>
                    <p className="text-[0.8125rem] text-muted-foreground">
                      {wholeNumber(calories)}&nbsp;kcal logged
                    </p>
                  </>
                ) : plan ? (
                  <>
                    <p className="line-clamp-2 leading-snug font-semibold">{plan.name}</p>
                    <p className="text-[0.8125rem] text-muted-foreground">
                      Planned, about {wholeNumber(plan.calories)}&nbsp;kcal
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">Nothing here yet</p>
                )}
              </div>
              {eaten.length === 0 && plan ? (
                <LogMealButton id={plan.id} name={plan.name} date={today} logged={false} />
              ) : (
                <Button
                  asChild
                  variant="ghost"
                  size="icon-sm"
                  className="size-10"
                  aria-label={`Add to ${MEAL_LABELS[slot].toLowerCase()}`}
                >
                  <Link href={`/nutrition?add=${slot}`}>
                    <Plus aria-hidden />
                  </Link>
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
