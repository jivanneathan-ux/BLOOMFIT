import { Card } from "@/components/ui/card";
import { ProgressBar, ProgressRing } from "@/components/ui/progress";
import { balance, calorieMessage, type Macros, type Targets } from "@/lib/nutrition";
import { cn, wholeNumber } from "@/lib/utils";

const MACROS = [
  { key: "protein_g", label: "Protein", color: "var(--rose)" },
  { key: "carbs_g", label: "Carbs", color: "var(--peach-deep)" },
  { key: "fat_g", label: "Fat", color: "var(--lavender-deep)" },
] as const;

export function CalorieCard({
  totals,
  targets,
  isToday = true,
  className,
}: {
  totals: Macros;
  targets: Targets;
  isToday?: boolean;
  className?: string;
}) {
  const { remaining, over } = balance(totals.calories, targets.calories);
  return (
    <Card className={cn("grid content-start", className)}>
      <h2 className="sr-only">Calories and macros</h2>
      {/* On the smallest phones the bars move below the ring. */}
      <div className="flex flex-wrap items-center gap-5 sm:gap-8">
        <ProgressRing
          value={totals.calories}
          max={targets.calories}
          label="Calories"
          size={150}
          stroke={13}
          className="mx-auto"
        >
          <span className="numeral block text-[2.6rem] leading-none">{wholeNumber(totals.calories)}</span>
          <span className="mt-0.5 block text-xs text-muted-foreground">
            of {wholeNumber(targets.calories)} kcal
          </span>
        </ProgressRing>
        <div className="grid min-w-32 flex-1 gap-3.5">
          {MACROS.map(({ key, label, color }) => (
            <div key={key}>
              <div className="mb-1.5 flex items-baseline justify-between gap-2 text-[0.8125rem]">
                <span className="font-semibold">{label}</span>
                <span className="whitespace-nowrap text-muted-foreground tabular-nums">
                  {wholeNumber(totals[key])} / {wholeNumber(targets[key])} g
                </span>
              </div>
              <ProgressBar value={totals[key]} max={targets[key]} label={label} color={color} />
            </div>
          ))}
        </div>
      </div>
      <div className="mt-5 rounded-xl bg-muted px-4 py-3">
        <p className="font-semibold">
          {over > 0
            ? `${wholeNumber(over)} kcal above your guide`
            : `${wholeNumber(remaining)} kcal remaining`}
        </p>
        <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">
          {isToday
            ? calorieMessage(totals.calories, targets.calories)
            : "Every day looks a little different, and that's fine."}
        </p>
      </div>
    </Card>
  );
}
