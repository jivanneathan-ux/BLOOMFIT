import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { HabitFlower } from "@/components/illustrations/flower";
import { Pinky } from "@/components/illustrations/pinky";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageSkeleton } from "@/components/ui/skeleton";
import { RecordsCard } from "@/components/workouts/records-card";
import { WeightProgressCard } from "@/components/workouts/weight-progress-card";
import { requirePrimary } from "@/lib/auth/viewer";
import { getHistory, getPersonalRecords, getWeightProgress, type HistorySession } from "@/lib/data/workouts";
import { formatDate } from "@/lib/dates";
import { formatDuration } from "@/lib/workouts";
import { plural, wholeNumber } from "@/lib/utils";

export const metadata: Metadata = { title: "Workout history" };

export default function HistoryPage({ searchParams }: PageProps<"/workouts/history">) {
  return (
    <>
      <PageHeader
        title="Your workouts"
        description="Every session you finished, and how your weights are growing."
        back={{ href: "/workouts", label: "Workouts" }}
      />
      <Suspense fallback={<PageSkeleton cards={4} />}>
        <History searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function History({ searchParams }: { searchParams: PageProps<"/workouts/history">["searchParams"] }) {
  const viewer = await requirePrimary();
  const { page: requested } = await searchParams;
  const page = Math.min(500, Math.max(1, Math.floor(Number(requested)) || 1));
  const [{ sessions, total, pages }, records, weightProgress] = await Promise.all([
    getHistory(viewer, page),
    getPersonalRecords(viewer),
    getWeightProgress(viewer, viewer.today),
  ]);

  if (total === 0) {
    return (
      <Card>
        <EmptyState
          art={<Pinky variant="gym" sizes="128px" className="h-44 aspect-[2/3] rounded-[2rem]" />}
          title="Your first session is waiting"
          action={
            <Button asChild>
              <Link href="/workouts">See this week</Link>
            </Button>
          }
        >
          Finish a workout and it will be kept here, with every weight and rep.
        </EmptyState>
      </Card>
    );
  }

  const months = new Map<string, HistorySession[]>();
  for (const session of sessions) {
    const month = formatDate(session.performed_on, "month");
    months.set(month, [...(months.get(month) ?? []), session]);
  }

  return (
    <>
      <WeightProgressCard summary={weightProgress} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-5">
        <div>
          {[...months].map(([month, entries]) => (
            <section key={month} className="mb-6">
              <h2 className="mb-2 px-1 text-[1.45rem] leading-tight">{month}</h2>
              <Card className="py-2 sm:py-2">
                <ul className="divide-y divide-border">
                  {entries.map((session) => (
                    <li key={session.id}>
                      <Link
                        href={`/workouts/session/${session.id}`}
                        className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3 outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
                      >
                        <HabitFlower done className="size-9 shrink-0" />
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-2 leading-snug font-semibold">{session.title}</span>
                          <span className="block text-[0.8125rem] text-muted-foreground">
                            {formatDate(session.performed_on, "medium")}, {plural(session.sets, "set")}
                            {session.duration_seconds
                              ? `, ${formatDuration(Math.max(60, Math.round(session.duration_seconds / 60) * 60))}`
                              : ""}
                            {session.volume > 0 ? `, ${wholeNumber(session.volume)} kg` : ""}
                          </span>
                          {session.note ? (
                            <span className="mt-0.5 line-clamp-2 block text-[0.8125rem] text-muted-foreground italic">
                              {session.note}
                            </span>
                          ) : null}
                        </span>
                        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </Card>
            </section>
          ))}
          {pages > 1 ? (
            <nav className="flex items-center justify-between gap-3" aria-label="Pages">
              {page > 1 ? (
                <Button asChild variant="outline">
                  <Link href={`/workouts/history?page=${page - 1}`}>Newer</Link>
                </Button>
              ) : (
                <span />
              )}
              <span className="text-sm text-muted-foreground">
                Page {Math.min(page, pages)} of {pages}
              </span>
              {page < pages ? (
                <Button asChild variant="outline">
                  <Link href={`/workouts/history?page=${page + 1}`}>Older</Link>
                </Button>
              ) : (
                <span />
              )}
            </nav>
          ) : null}
        </div>
        <RecordsCard records={records} />
      </div>
    </>
  );
}
