import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Pinky } from "@/components/illustrations/pinky";
import type { Note } from "@/lib/data/notes";
import { messageKindLabel } from "@/lib/encouragement";

/** Appears only while a note is waiting to be opened. */
export function NoteCard({ note, count }: { note: Note; count: number }) {
  return (
    <Link
      href={`/notes?open=${note.id}`}
      className="flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-lift transition-transform duration-200 ease-petal outline-none focus-visible:ring-4 focus-visible:ring-ring/35 active:scale-[0.99]"
    >
      <Pinky variant="note" sizes="80px" className="h-24 aspect-[2/3] rounded-2xl" />
      <span className="min-w-0 flex-1">
        <span className="font-display block text-[1.35rem] leading-tight font-semibold sm:text-2xl">
          A little note for&nbsp;you&nbsp;💌
        </span>
        <span className="block text-sm text-muted-foreground">
          {count > 1 ? `${count} notes are waiting` : messageKindLabel(note.kind)}
        </span>
      </span>
      <ArrowRight className="size-5 shrink-0 text-rose-ink" aria-hidden />
    </Link>
  );
}
