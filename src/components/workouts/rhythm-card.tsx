import { Card } from "@/components/ui/card";
import { HabitFlower } from "@/components/illustrations/flower";
import { plural } from "@/lib/utils";

/** A streak in weeks, so rest days never break it. */
export function RhythmCard({
  rhythm,
  doneThisWeek,
}: {
  rhythm: { current_weeks: number; best_weeks: number; weekly_minimum: number };
  doneThisWeek: number;
}) {
  const left = Math.max(0, rhythm.weekly_minimum - doneThisWeek);
  return (
    <Card className="bg-linear-to-br from-card to-blush">
      <h2 className="text-[1.45rem] leading-tight">Your rhythm</h2>
      <p className="mt-1">
        <span className="numeral text-[2.6rem] leading-none">{rhythm.current_weeks}</span>{" "}
        <span className="text-muted-foreground">
          {rhythm.current_weeks === 1 ? "week" : "weeks"} in bloom
        </span>
      </p>
      <div className="mt-3 flex gap-1.5" aria-hidden>
        {Array.from({ length: Math.max(rhythm.weekly_minimum, Math.min(6, doneThisWeek)) }, (_, index) => (
          <HabitFlower key={index} done={index < doneThisWeek} className="size-8" />
        ))}
      </div>
      <p className="mt-2 text-[0.8125rem] text-muted-foreground">
        {left === 0
          ? `${plural(doneThisWeek, "session")} this week. Your streak is safe, so rest as much as you like.`
          : `${plural(left, "session")} to go this week. A week with ${rhythm.weekly_minimum} sessions keeps it growing.`}
        {rhythm.best_weeks > rhythm.current_weeks
          ? ` Your longest: ${plural(rhythm.best_weeks, "week")}.`
          : ""}
      </p>
    </Card>
  );
}
