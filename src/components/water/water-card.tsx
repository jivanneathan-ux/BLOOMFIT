"use client";

import { useOptimistic, useState } from "react";
import Link from "next/link";
import { Plus, Shirt } from "lucide-react";
import { Panda3D } from "@/components/shared/panda-3d";
import { useMounted } from "@/hooks/use-mounted";
import type { PandaLook } from "@/lib/panda-look";
import { waterPandaMood, type PandaAccessory } from "@/lib/panda-mood";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAction } from "@/hooks/use-action";
import { addWater } from "@/lib/actions/wellbeing";
import type { IsoDate } from "@/lib/dates";
import { cn, percent, wholeNumber } from "@/lib/utils";
import { WaterAmountSheet } from "./water-amount-sheet";

export function useWater(total: number, date: IsoDate) {
  const { run } = useAction();
  const [shown, addShown] = useOptimistic(total, (current, amount: number) => current + amount);
  const add = (amount: number, onSuccess?: () => void) =>
    run(
      () => {
        addShown(amount);
        return addWater(amount, date);
      },
      { onSuccess },
    );
  return { shown, add };
}

export function WaterCard({
  total,
  goal,
  date,
  accessory = "none",
  look,
  className,
}: {
  total: number;
  goal: number;
  date: IsoDate;
  /** A win she gets to wear, from her badges. */
  accessory?: PandaAccessory;
  /** The outfit she picked for Pinky in the dressing room. */
  look?: PandaLook;
  className?: string;
}) {
  const { shown, add } = useWater(total, date);
  const [customOpen, setCustomOpen] = useState(false);
  const share = percent(shown, goal);
  const mounted = useMounted();
  const mood = waterPandaMood(mounted ? new Date().getHours() : 12, share);

  return (
    <Card className={cn("bg-linear-to-br from-lavender to-card", className)}>
      <div className="flex items-center gap-5">
        <Panda3D
          mood={mood}
          hint={false}
          spin={false}
          accessory={accessory}
          look={look}
          className="h-36 aspect-[2/3] w-24 shrink-0"
        />
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.45rem] leading-tight">
            <Link href="/water" className="underline-offset-4 hover:underline">
              Water
            </Link>
          </h2>
          <p className="mt-1" aria-live="polite">
            <span className="numeral text-[2.1rem] leading-none">{wholeNumber(shown)}</span>{" "}
            <span className="text-sm whitespace-nowrap text-muted-foreground">of {wholeNumber(goal)} ml</span>
          </p>
          <p className="mt-1 text-[0.8125rem] text-muted-foreground">
            {share >= 100
              ? "Fresh as dew. Well done!"
              : share > 50
                ? "More than halfway there."
                : share === 50
                  ? "Halfway there."
                  : "One sip at a time."}
          </p>
          <Link
            href="/profile#dress-pinky"
            className="mt-1.5 inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-rose-ink underline-offset-4 hover:underline"
          >
            <Shirt className="size-3.5" aria-hidden /> Dress her up
          </Link>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Button variant="outline" className="flex-1 max-[359px]:px-3" onClick={() => add(250)}>
          +250 ml<span className="sr-only"> of water</span>
        </Button>
        <Button variant="outline" className="flex-1 max-[359px]:px-3" onClick={() => add(500)}>
          +500 ml<span className="sr-only"> of water</span>
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label="Add another amount"
          onClick={() => setCustomOpen(true)}
        >
          <Plus className="size-5" aria-hidden />
        </Button>
      </div>
      <WaterAmountSheet open={customOpen} onOpenChange={setCustomOpen} onAdd={(amount) => add(amount)} />
    </Card>
  );
}
