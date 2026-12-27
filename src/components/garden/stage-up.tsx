"use client";

import { useEffect, useMemo, useState } from "react";
import { Flower3D } from "@/components/garden/flower-3d";
import { Panda3D } from "@/components/shared/panda-3d";
import { PetalShower } from "@/components/shared/petals";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMounted } from "@/hooks/use-mounted";
import type { PandaLook } from "@/lib/panda-look";
import type { PandaAccessory } from "@/lib/panda-mood";
import { flowerForMonthKey } from "@/lib/flower";
import { stageInfo, type GrowthStage } from "@/lib/rewards";

const ORDER: GrowthStage[] = ["seed", "sprout", "plant", "bud", "bloom"];
const KEY = "bloomfit:garden-stage";

/**
 * When this month's flower has grown a stage since she last looked,
 * bloom the jump here once — previous stage finishing, then this one
 * opening — with Pinky dancing beside it. Remembered on this device.
 */
export function StageUpCelebration({
  stage,
  progress,
  monthKey,
  accessory,
  look,
}: {
  stage: GrowthStage;
  /** 0–100 through the current stage, as stageProgress reports. */
  progress: number;
  monthKey: string;
  accessory?: PandaAccessory;
  look?: PandaLook;
}) {
  const mounted = useMounted();
  const [dismissed, setDismissed] = useState(false);
  const [anim, setAnim] = useState(0);
  const idx = ORDER.indexOf(stage);

  const grew = useMemo(() => {
    if (!mounted || idx === 0) return false;
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as {
        month?: string;
        stage?: number;
      } | null;
      return saved?.month === monthKey && typeof saved.stage === "number" && saved.stage < idx;
    } catch {
      return false;
    }
  }, [mounted, idx, monthKey]);

  useEffect(() => {
    if (!mounted || grew) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ month: monthKey, stage: idx }));
    } catch {
      /* private mode: she will simply see no celebration */
    }
  }, [mounted, grew, monthKey, idx]);

  const show = grew && !dismissed;

  useEffect(() => {
    if (!show) return;
    const duration = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 1800;
    let raf = 0;
    const started = performance.now();
    const step = (now: number) => {
      const p = duration <= 1 ? 1 : Math.min(1, (now - started) / duration);
      setAnim(p);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [show]);

  if (!show) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(KEY, JSON.stringify({ month: monthKey, stage: idx }));
    } catch {
      /* private mode */
    }
  };

  const previous = ORDER[idx - 1];
  const eased = 1 - Math.pow(1 - anim, 3);
  const bloomStage = eased < 0.4 ? previous : stage;
  const bloomProgress = eased < 0.4 ? 80 + 20 * (eased / 0.4) : progress * ((eased - 0.4) / 0.6);
  const info = stageInfo(stage);

  return (
    <Card className="relative overflow-hidden bg-linear-to-br from-blush via-card to-lavender shadow-lift">
      <PetalShower count={26} />
      <div className="relative flex flex-wrap items-center justify-center gap-x-2 px-4 pt-2">
        <Flower3D
          stage={bloomStage}
          progress={bloomProgress}
          flower={flowerForMonthKey(monthKey)}
          interactive={false}
          className="h-44 w-40 shrink-0"
        />
        <Panda3D mood="dance" interactive={false} accessory={accessory} look={look} className="h-36 w-28 shrink-0" />
      </div>
      <div className="relative px-6 pb-6 text-center">
        <h2 className="text-[1.7rem] leading-tight">Your flower grew!</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          It is now a {info.name.toLowerCase()}. {info.note}
        </p>
        <Button className="mt-4" onClick={dismiss}>
          Lovely
        </Button>
      </div>
    </Card>
  );
}
