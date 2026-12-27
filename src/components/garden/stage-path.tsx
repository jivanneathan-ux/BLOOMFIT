import { GrowthFlower } from "@/components/illustrations/flower";
import type { MonthFlower } from "@/lib/flower";
import { GROWTH_STAGES, type GrowthStage } from "@/lib/rewards";
import { cn } from "@/lib/utils";

/** The five stages from seed to full bloom, with the current one marked. */
export function StagePath({ stage, flower }: { stage: GrowthStage; flower?: MonthFlower }) {
  const reached = GROWTH_STAGES.findIndex((entry) => entry.stage === stage);
  return (
    <ol className="grid grid-cols-5 gap-1">
      {GROWTH_STAGES.map((entry, index) => (
        <li key={entry.stage} aria-current={index === reached ? "step" : undefined} className="text-center">
          <span
            className={cn(
              "grid justify-items-center rounded-2xl py-1.5",
              index === reached && "bg-card/75 shadow-card",
            )}
          >
            <GrowthFlower
              stage={entry.stage}
              flower={flower}
              still
              className={cn("h-16", index > reached && "opacity-35 saturate-50")}
            />
          </span>
          <span
            className={cn(
              "mt-1 block text-[0.6875rem] leading-tight",
              index === reached ? "font-bold" : "text-muted-foreground",
            )}
          >
            {entry.name}
          </span>
        </li>
      ))}
    </ol>
  );
}
