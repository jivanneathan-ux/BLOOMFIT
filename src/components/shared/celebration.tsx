"use client";

import { createContext, useCallback, useContext, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { Dialog } from "radix-ui";
import { Button } from "@/components/ui/button";
import { badgeInfo, stageInfo, type Badge, type GrowthStage } from "@/lib/rewards";
import { Flower3D } from "@/components/garden/flower-3d";
import { flowerForMonthKey, type MonthFlower } from "@/lib/flower";
import { Panda3D } from "@/components/shared/panda-3d";
import { BadgeIcon } from "./badge-icon";
import { PetalShower } from "./petals";

interface Celebrate {
  /** Shows new badges, if there are any. */
  badges: (earned: Badge[]) => void;
  /** Petals on their own. */
  petals: () => void;
}

const CelebrationContext = createContext<Celebrate | null>(null);

export function useCelebrate(): Celebrate {
  const celebrate = useContext(CelebrationContext);
  if (!celebrate) throw new Error("useCelebrate needs CelebrationProvider above it");
  return celebrate;
}

const STAGE_BADGES: Record<string, GrowthStage> = {
  month_sprout: "sprout",
  month_plant: "plant",
  month_bud: "bud",
  month_bloom: "bloom",
};

const noSubscribe = () => () => {};
const clientMonth = () => new Date().toISOString().slice(0, 7);

export function CelebrationProvider({ children }: { children: ReactNode }) {
  // Her stage dialog shows this month's species; the server snapshot is December's tulip.
  const monthKey = useSyncExternalStore(noSubscribe, clientMonth, () => "2026-12");
  const flower: MonthFlower = flowerForMonthKey(monthKey);
  const [queue, setQueue] = useState<Badge[]>([]);
  const [shower, setShower] = useState(0);
  const current = queue[0];

  const petals = useCallback(() => {
    setShower((run) => run + 1);
    window.setTimeout(() => setShower((run) => Math.max(0, run - 1)), 6500);
  }, []);
  const badges = useCallback(
    (earned: Badge[]) => {
      if (earned.length === 0) return;
      setQueue((waiting) => [...waiting, ...earned]);
      petals();
    },
    [petals],
  );
  const value = useMemo(() => ({ badges, petals }), [badges, petals]);
  const next = () => setQueue((waiting) => waiting.slice(1));

  const stage = current ? STAGE_BADGES[current.badge_key] : undefined;
  const info = current ? badgeInfo(current.badge_key) : null;

  return (
    <CelebrationContext value={value}>
      {children}
      {shower > 0 ? <PetalShower key={shower} /> : null}
      <Dialog.Root open={Boolean(current)} onOpenChange={(open) => (open ? null : next())}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-60 bg-[#3a2432]/45 data-[state=open]:animate-in data-[state=open]:fade-in-0 dark:bg-black/60" />
          <Dialog.Content className="fixed top-1/2 left-1/2 z-60 w-[calc(100%-2.5rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-3xl bg-popover p-7 text-center text-popover-foreground shadow-lift outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-90">
            {stage ? (
              <Flower3D stage={stage} progress={50} flower={flower} interactive={false} className="mx-auto h-44 w-40" />
            ) : current ? (
              <div className="flex items-end justify-center gap-2">
                <Panda3D mood="dance" interactive={false} className="h-32 w-28 shrink-0" />
                <BadgeIcon badgeKey={current.badge_key} className="size-24" />
              </div>
            ) : null}
            <Dialog.Title className="mt-4 text-3xl leading-tight">
              {stage ? stageInfo(stage).name : info?.title}
            </Dialog.Title>
            <Dialog.Description className="mt-1.5 text-sm text-muted-foreground">
              {stage ? stageInfo(stage).note : info?.description}
            </Dialog.Description>
            <Button size="lg" className="mt-6 w-full" onClick={next}>
              {queue.length > 1 ? `Next (${queue.length - 1} more)` : "Lovely"}
            </Button>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </CelebrationContext>
  );
}
