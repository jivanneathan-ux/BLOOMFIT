import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Guide } from "@/components/workouts/exercise-guide";
import { SessionScreen, SessionSkeleton } from "@/components/workouts/player/session-screen";
import { requirePrimary } from "@/lib/auth/viewer";
import { getCareReminders, getLastPerformance, getProgramme, getSession } from "@/lib/data/workouts";
import { withinLastHours } from "@/lib/aftercare";
import { guideFor, swapCandidates } from "@/lib/exercise-library";
import { pandaLookOf } from "@/lib/panda-look";
import { plainName } from "@/lib/utils";
import { uuid } from "@/lib/validation/common";

export const metadata: Metadata = { title: "Workout" };

export default function SessionPage({ params }: PageProps<"/workouts/session/[id]">) {
  return (
    <Suspense fallback={<SessionSkeleton />}>
      <Session params={params} />
    </Suspense>
  );
}

async function Session({ params }: { params: PageProps<"/workouts/session/[id]">["params"] }) {
  const { id } = await params;
  if (!uuid.safeParse(id).success) notFound();
  const viewer = await requirePrimary();
  const session = await getSession(viewer, id);
  if (!session) notFound();

  const keys = session.exercises.map((exercise) => exercise.key);
  const [last, programme] =
    session.status === "in_progress"
      ? await Promise.all([getLastPerformance(viewer, keys), getProgramme(viewer)])
      : [{}, []];
  const care = session.status === "completed" ? await getCareReminders(viewer, id) : [];
  const careRecent = withinLastHours(session.completed_at, 3);
  const written = new Map(
    programme.flatMap((day) => day.exercises).map((exercise) => [exercise.key, exercise.instructions]),
  );
  const guides: Record<string, Guide> = Object.fromEntries(
    keys.map((key) => [key, guideFor(key, written.get(key))]),
  );
  const swaps: Record<string, { key: string; name: string; equipment: string }[]> = Object.fromEntries(
    session.exercises.map((exercise) => [
      exercise.key,
      swapCandidates(exercise).map((guide) => ({
        key: guide.key,
        name: guide.name,
        equipment: guide.equipment,
      })),
    ]),
  );
  return (
    <SessionScreen
      key={session.id}
      session={session}
      last={last}
      guides={guides}
      swaps={swaps}
      care={care}
      careRecent={careRecent}
      name={plainName(viewer.profile.display_name)}
      look={pandaLookOf(viewer.profile)}
    />
  );
}
