"use client";

import { useState } from "react";
import { useCelebrate } from "@/components/shared/celebration";
import { Skeleton } from "@/components/ui/skeleton";
import type { Guide } from "@/components/workouts/exercise-guide";
import { useMounted } from "@/hooks/use-mounted";
import type { FinishedWorkout } from "@/lib/actions/workouts";
import type { CareReminder, LastTime, WorkoutSession } from "@/lib/data/workouts";
import type { PandaLook } from "@/lib/panda-look";
import { Player } from "./player";
import { SessionReview } from "./session-review";

export function SessionSkeleton() {
  return (
    <div className="grid gap-3 pt-4" aria-busy="true" aria-label="Loading your workout">
      <Skeleton className="h-14 rounded-2xl" />
      <Skeleton className="h-96 rounded-2xl" />
      <Skeleton className="h-20 rounded-2xl" />
      <Skeleton className="h-20 rounded-2xl" />
      <Skeleton className="h-20 rounded-2xl" />
    </div>
  );
}

/** Player while the session is open, review once it is finished. */
export function SessionScreen({
  session,
  last,
  guides,
  swaps,
  care,
  careRecent,
  name,
  look,
}: {
  session: WorkoutSession;
  last: Record<string, LastTime>;
  guides: Record<string, Guide>;
  swaps: Record<string, { key: string; name: string; equipment: string }[]>;
  care: CareReminder[];
  careRecent: boolean;
  name: string;
  look?: PandaLook;
}) {
  const mounted = useMounted();
  const celebrate = useCelebrate();
  const [finished, setFinished] = useState<FinishedWorkout | null>(null);

  if (session.status === "completed")
    return (
      <SessionReview session={session} finished={finished} care={care} careRecent={careRecent} name={name} look={look} />
    );
  // The clock and the sets kept on this phone only exist in the browser.
  if (!mounted || finished) return <SessionSkeleton />;
  return (
    <Player
      look={look}
      session={session}
      last={last}
      guides={guides}
      swaps={swaps}
      onFinished={(result) => {
        setFinished(result);
        window.scrollTo({ top: 0 });
        celebrate.petals();
      }}
    />
  );
}
