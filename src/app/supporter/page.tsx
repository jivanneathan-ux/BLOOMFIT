import type { Metadata } from "next";
import { Suspense } from "react";
import { AccountCard } from "@/components/settings/account-card";
import { ThemeCard } from "@/components/settings/theme-card";
import { ConnectCard } from "@/components/supporter/connect-card";
import { LiveCheerCard } from "@/components/supporter/live-cheer-card";
import { NoteComposer } from "@/components/supporter/note-composer";
import { SentNotes } from "@/components/supporter/sent-notes";
import { SharedCard } from "@/components/supporter/shared-card";
import { SupporterSettings } from "@/components/supporter/supporter-settings";
import { TodayCard } from "@/components/supporter/today-card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requireSupporter } from "@/lib/auth/viewer";
import {
  getConnection,
  getLiveWorkout,
  getSentNotes,
  getSharedSummary,
  getTodayActivity,
} from "@/lib/data/notes";
import { formatMoment } from "@/lib/dates";
import { celebrationMoments } from "@/lib/moments";
import { themeSchema } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "For her" };

export default function SupporterPage({ searchParams }: PageProps<"/supporter">) {
  return (
    <Suspense fallback={<PageSkeleton cards={3} />}>
      <Supporter searchParams={searchParams} />
    </Suspense>
  );
}

async function Supporter({ searchParams }: Pick<PageProps<"/supporter">, "searchParams">) {
  const viewer = await requireSupporter();
  const [connection, notes, summary, live, today, params] = await Promise.all([
    getConnection(viewer),
    getSentNotes(viewer),
    getSharedSummary(viewer),
    getLiveWorkout(viewer),
    getTodayActivity(viewer),
    searchParams,
  ]);
  const draft = typeof params.note === "string" ? params.note.trim().slice(0, 4000) : "";
  const moments = summary ? celebrationMoments(summary) : [];
  const { timezone, display_name } = viewer.profile;
  const partner = connection?.partner_name ?? null;
  return (
    <>
      <h1 className="mt-4 mb-1.5 text-[2.35rem] leading-[1.05] lg:text-5xl">Help her bloom 🌷</h1>
      <p className="mb-6 text-muted-foreground">A few kind words can carry someone through a whole week.</p>
      <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-5">
        <div className="grid gap-4 lg:gap-5">
          {connection ? null : <ConnectCard />}
          {connection ? <TodayCard activity={today} /> : null}
          {connection ? <LiveCheerCard initialLive={live} name={partner ?? "her"} /> : null}
          <NoteComposer
            key={draft || "blank"}
            name={partner ?? "her"}
            connected={connection !== null}
            initialNote={draft || undefined}
          />
          <SentNotes
            notes={notes.map((note) => ({
              ...note,
              sent: formatMoment(note.created_at, timezone),
              opened: note.read_at ? formatMoment(note.read_at, timezone) : null,
              scheduled: note.isScheduled ? formatMoment(note.deliver_at, timezone) : null,
            }))}
          />
        </div>
        <div className="grid gap-4 lg:gap-5">
          {summary ? <SharedCard summary={summary} moments={moments} /> : null}
          <SupporterSettings key={display_name} name={display_name} partner={partner} />
          <ThemeCard theme={themeSchema.catch("light").parse(viewer.profile.theme)} />
          <AccountCard
            email={viewer.email}
            deletes="Your account and every note you sent are removed for good, from her letterbox too. This can't be undone."
          />
        </div>
      </div>
    </>
  );
}
