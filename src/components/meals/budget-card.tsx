import { Wallet } from "lucide-react";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { formatRinggit, type summariseBudget } from "@/lib/nutrition";
import { cn } from "@/lib/utils";

export function BudgetNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "flex items-start gap-2.5 rounded-xl bg-peach px-4 py-3 text-[0.8125rem] leading-snug font-medium text-peach-ink",
        className,
      )}
    >
      <Wallet className="mt-px size-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function BudgetCard({
  budget,
  weekly,
}: {
  budget: ReturnType<typeof summariseBudget>;
  weekly: number;
}) {
  return (
    <Card>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[1.45rem] leading-tight">This week&apos;s spending</h2>
        <p className="shrink-0 text-sm text-muted-foreground">of {formatRinggit(weekly)}</p>
      </div>
      <p className="numeral mt-1 text-[2.6rem] leading-tight">{formatRinggit(budget.total)}</p>
      <ProgressBar
        value={budget.total}
        max={weekly}
        label="Weekly budget used"
        color="var(--peach-deep)"
        className="mt-2"
      />
      {budget.over > 0 ? (
        <BudgetNote className="mt-4">
          {formatRinggit(budget.over)} over your weekly budget. Swapping one or two meals brings it back.
        </BudgetNote>
      ) : (
        <p className="mt-2 text-[0.8125rem] text-muted-foreground">
          {formatRinggit(budget.remaining)} still free. Prices are estimates.
        </p>
      )}
    </Card>
  );
}
