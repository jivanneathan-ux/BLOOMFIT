import type { ComponentType } from "react";
import { Award, Droplets, Dumbbell, ListChecks, Scale, UtensilsCrossed } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/card";
import type { TodayActivity } from "@/lib/data/notes";
import { formatDate } from "@/lib/dates";
import { badgeInfo } from "@/lib/rewards";
import { compactNumber, plainName, plural, wholeNumber } from "@/lib/utils";

interface TodayRow {
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  headline: string;
  detail: string | null;
}

function rowsFor(activity: TodayActivity): TodayRow[] {
  const rows: TodayRow[] = [];

  if (activity.workout) {
    const { completed, titles, minutes, sets, volume_kg: volume } = activity.workout;
    if (completed > 0) {
      const bits = [
        minutes > 0 ? plural(minutes, "minute") : null,
        sets > 0 ? plural(sets, "set") : null,
        volume > 0 ? `${wholeNumber(volume)} kg lifted` : null,
      ].filter((bit): bit is string => bit !== null);
      rows.push({
        icon: Dumbbell,
        headline: titles.length > 0 ? titles.join(", ") : plural(completed, "workout") + " finished",
        detail: bits.length > 0 ? bits.join(" · ") : "Finished today",
      });
    } else {
      rows.push({
        icon: Dumbbell,
        headline: "No workout finished yet",
        detail: "Workouts she finishes today will appear here",
      });
    }
  }

  if (activity.water) {
    const { ml, goal_ml: goal } = activity.water;
    const reached = goal > 0 && ml >= goal;
    rows.push({
      icon: Droplets,
      headline: `${wholeNumber(ml)} ml of water`,
      detail: reached
        ? `Goal reached · ${wholeNumber(goal)} ml`
        : `${wholeNumber(goal)} ml goal, so far today`,
    });
  }

  if (activity.nutrition) {
    const { meals_logged: meals, calories, protein_g: protein } = activity.nutrition;
    if (meals > 0) {
      const bits = [
        calories > 0 ? `${wholeNumber(calories)} kcal` : null,
        protein > 0 ? `${wholeNumber(protein)} g protein` : null,
      ].filter((bit): bit is string => bit !== null);
      rows.push({
        icon: UtensilsCrossed,
        headline: `${plural(meals, "meal")} logged today`,
        detail: bits.length > 0 ? bits.join(" · ") : null,
      });
    } else {
      rows.push({
        icon: UtensilsCrossed,
        headline: "No meals logged yet",
        detail: "Totals only — never her food diary",
      });
    }
  }

  if (activity.habits) {
    const { done, possible } = activity.habits;
    rows.push({
      icon: ListChecks,
      headline: possible > 0 ? `${done} of ${possible} habits done` : "Habits",
      detail: done > 0 ? "Ticked off today" : "Nothing ticked off yet today",
    });
  }

  if (activity.weight) {
    rows.push({
      icon: Scale,
      headline: "Checked in today",
      detail: `${compactNumber(activity.weight.latest_kg)} kg`,
    });
  }

  if (activity.badges_today && activity.badges_today.length > 0) {
    rows.push({
      icon: Award,
      headline: "Badge earned today",
      detail: activity.badges_today.map((key) => badgeInfo(key).title).join(" · "),
    });
  }

  return rows;
}

/**
 * What she did today, as far as she chose to share. Today's totals for the
 * switches she turned on — never entries. Hidden entirely when nothing is
 * shared, so an empty day and an unshared day never get confused with each
 * other on the supporter side… the week card explains the switches then.
 */
export function TodayCard({ activity }: { activity: TodayActivity | null }) {
  if (!activity) return null;
  const rows = rowsFor(activity);
  if (rows.length === 0) return null;

  const name = plainName(activity.name);
  return (
    <Card>
      <CardHeader
        title={`What ${name} did today`}
        description={`${formatDate(activity.today, "medium")} · only what she chose to share`}
      />
      <ul className="-mx-1 divide-y divide-border">
        {rows.map(({ icon: Icon, headline, detail }) => (
          <li key={headline} className="flex items-center gap-3 px-1 py-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-blush text-rose-ink">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="min-w-0">
              <span className="block leading-snug font-semibold">{headline}</span>
              {detail ? <span className="block text-sm text-muted-foreground">{detail}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
