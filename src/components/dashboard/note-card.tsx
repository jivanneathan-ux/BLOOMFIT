import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Note } from "@/lib/data/notes";
import { messageKindLabel } from "@/lib/encouragement";

/** Appears only while a note is waiting to be opened. */
export function NoteCard({ note, count }: { note: Note; count: number }) {
  return (
    <Link
      href={`/notes?open=${note.id}`}
      className="flex items-center gap-4 rounded-2xl border border-border/70 bg-card p-4 shadow-lift transition-transform duration-200 ease-petal outline-none focus-visible:ring-4 focus-visible:ring-ring/35 active:scale-[0.99]"
    >
      <Envelope className="w-16 shrink-0" />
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

export function Envelope({ className, open = false }: { className?: string; open?: boolean }) {
  return (
    <svg viewBox="0 0 96 72" className={className} aria-hidden>
      <rect x="4" y="14" width="88" height="54" rx="9" fill="#f4c7d5" />
      <path d="M8 64 40 38h16l32 26" fill="#f8dde5" />
      <path
        d={open ? "M8 18 48 -12 88 18Z" : "M7 19C6 15 9 14 12 14H84c3 0 6 1 5 5L54 46c-4 3-8 3-12 0Z"}
        fill="#eeb4c6"
      />
      <path d="M48 47c-9-6-12-10-12-14 0-7 9-8 12-2 3-6 12-5 12 2 0 4-3 8-12 14Z" fill="#765365" />
    </svg>
  );
}
