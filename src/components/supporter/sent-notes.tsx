"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Pinky } from "@/components/illustrations/pinky";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/confirm";
import { EmptyState } from "@/components/ui/empty-state";
import { useAction } from "@/hooks/use-action";
import { deleteNote } from "@/lib/actions/notes";
import type { SentNote } from "@/lib/data/notes";
import { messageKindLabel } from "@/lib/encouragement";

const SHOWN = 5;

export function SentNotes({
  notes,
}: {
  notes: (SentNote & { sent: string; opened: string | null; scheduled: string | null })[];
}) {
  const [showAll, setShowAll] = useState(false);
  const { run } = useAction();
  const confirm = useConfirm();
  const remove = async (id: string) => {
    const sure = await confirm({
      title: "Take this note back?",
      description: "It disappears from her letterbox too, even if she kept it close.",
      confirmLabel: "Take it back",
      danger: true,
    });
    if (sure) run(() => deleteNote(id), { success: "Taken back" });
  };
  return (
    <Card>
      <CardHeader title="Notes you sent" className="mb-1" />
      {notes.length === 0 ? (
        <EmptyState
          art={<Pinky variant="note" sizes="112px" className="h-36 aspect-[2/3] rounded-[2rem]" />}
          title="Your first note"
          className="py-5"
        >
          A few honest words are more than enough.
        </EmptyState>
      ) : (
        <ul className="divide-y divide-border">
          {(showAll ? notes : notes.slice(0, SHOWN)).map((note) => (
            <li key={note.id} className="flex items-start gap-2 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="text-[0.8125rem] text-muted-foreground">
                  {messageKindLabel(note.kind)}, {note.sent}
                </p>
                {note.title ? <p className="font-semibold break-words">{note.title}</p> : null}
                <p className="line-clamp-4 break-words whitespace-pre-wrap">{note.body}</p>
                {note.scheduled || note.waiting || note.opened ? (
                  <p className="mt-1 text-[0.8125rem] font-semibold text-rose-ink">
                    {note.scheduled
                      ? `Scheduled for ${note.scheduled}`
                      : note.waiting
                        ? "Waiting for her to join"
                        : `Opened ${note.opened}`}
                  </p>
                ) : null}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="-mr-2 text-muted-foreground"
                aria-label="Take this note back"
                onClick={() => void remove(note.id)}
              >
                <Trash2 className="size-4.5" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {notes.length > SHOWN ? (
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => setShowAll(!showAll)}>
          {showAll ? "Show fewer" : `Show all ${notes.length}`}
        </Button>
      ) : null}
    </Card>
  );
}
