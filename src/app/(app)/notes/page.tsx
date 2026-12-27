import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { NoteBox } from "@/components/notes/note-box";
import { Button } from "@/components/ui/button";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";
import { getConnection, getNotes } from "@/lib/data/notes";
import { formatMoment } from "@/lib/dates";
import { pandaLookOf } from "@/lib/panda-look";
import { dailyMessage } from "@/lib/encouragement";

export const metadata: Metadata = { title: "Little notes" };

export default function NotesPage({ searchParams }: PageProps<"/notes">) {
  return (
    <>
      <PageHeader title="A little note from you 💌" />
      <Suspense fallback={<PageSkeleton cards={2} />}>
        <Notes searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Notes({ searchParams }: { searchParams: PageProps<"/notes">["searchParams"] }) {
  const viewer = await requirePrimary();
  const [notes, connection, { open }] = await Promise.all([
    getNotes(viewer),
    getConnection(viewer),
    searchParams,
  ]);
  return (
    <>
      <p className="font-display mb-6 rounded-2xl bg-linear-to-r from-lavender to-blush px-6 py-5 text-[1.45rem] leading-snug font-semibold">
        {dailyMessage(viewer.today)}
      </p>
      <NoteBox
        look={pandaLookOf(viewer.profile)}
        notes={notes.map((note) => ({
          ...note,
          sent: formatMoment(note.created_at, viewer.profile.timezone),
        }))}
        from={connection?.partner_name ?? null}
        openId={typeof open === "string" ? open : null}
        emptyAction={
          connection ? null : (
            <Button asChild variant="soft">
              <Link href="/settings">Invite someone who loves you</Link>
            </Button>
          )
        }
      />
    </>
  );
}
