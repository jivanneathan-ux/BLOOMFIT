"use client";

import { useEffect, useRef, useState } from "react";
import { Heart, Trash2 } from "lucide-react";
import { Pinky } from "@/components/illustrations/pinky";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/confirm";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { Panda3D } from "@/components/shared/panda-3d";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { deleteNote, markNoteRead, setNoteFavourite } from "@/lib/actions/notes";
import type { Note } from "@/lib/data/notes";
import { messageKindLabel } from "@/lib/encouragement";
import type { PandaLook } from "@/lib/panda-look";
import { cn } from "@/lib/utils";

export type DatedNote = Note & { sent: string };

/** Sealed envelopes on top, opened letters below. */
export function NoteBox({
  notes,
  from,
  openId,
  emptyAction,
  look,
}: {
  notes: DatedNote[];
  from: string | null;
  openId: string | null;
  emptyAction?: React.ReactNode;
  look?: PandaLook;
}) {
  const [reading, setReading] = useState<{ open: boolean; id: string | null }>({ open: false, id: null });
  const [show, setShow] = useState<"all" | "favourites">("all");
  const { run } = useAction();
  const { run: favourite } = useAction();
  const confirm = useConfirm();

  const sealed = notes.filter((note) => note.read_at === null);
  const opened = notes.filter((note) => note.read_at !== null && (show === "all" || note.is_favourite));
  const hasOpened = notes.some((note) => note.read_at !== null);
  const letter = notes.find((note) => note.id === reading.id) ?? null;

  const open = (note: DatedNote) => {
    setReading({ open: true, id: note.id });
    if (note.read_at === null) run(() => markNoteRead(note.id));
  };
  const remove = async (note: DatedNote) => {
    const sure = await confirm({
      title: "Delete this note?",
      description: "It disappears for both of you and can't come back.",
      confirmLabel: "Delete note",
      danger: true,
    });
    if (!sure) return;
    setReading((current) => ({ ...current, open: false }));
    run(() => deleteNote(note.id), { success: "Note deleted" });
  };

  // A tap on the dashboard or on a notification opens the note straight away.
  const start = useRef({ openId, notes, open });
  useEffect(() => {
    const wanted = start.current.notes.find((note) => note.id === start.current.openId);
    if (!start.current.openId) return;
    window.history.replaceState(null, "", "/notes");
    if (wanted) start.current.open(wanted);
    start.current.openId = null;
  }, []);

  return (
    <>
      {notes.length === 0 ? (
        <Card>
          <EmptyState
            art={<Pinky variant="note" sizes="128px" className="h-44 aspect-[2/3] rounded-[2rem]" />}
            title="Your letterbox"
            action={emptyAction}
          >
            Little notes will be kept here, so you can come back to them whenever you like.
          </EmptyState>
        </Card>
      ) : null}

      {sealed.length > 0 ? (
        <section aria-label="Waiting to be opened" className="mb-6 grid gap-3 sm:grid-cols-2">
          {sealed.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() => open(note)}
              className="flex items-center gap-4 rounded-2xl border border-border/70 bg-linear-to-br from-petal to-card p-5 text-left shadow-lift transition-transform duration-200 ease-petal outline-none focus-visible:ring-4 focus-visible:ring-ring/35 active:scale-[0.98]"
            >
              <Pinky variant="note" sizes="80px" className="h-24 aspect-[2/3] rounded-2xl" />
              <span className="min-w-0">
                <span className="font-display block text-2xl leading-tight font-semibold">
                  {messageKindLabel(note.kind)}
                </span>
                <span className="block text-sm text-muted-foreground">{note.sent}</span>
                <span className="mt-1 block text-sm font-semibold text-rose-ink">Tap to open</span>
              </span>
            </button>
          ))}
        </section>
      ) : null}

      {hasOpened ? (
        <section aria-label="Opened notes">
          <Segmented
            label="Which notes"
            value={show}
            onChange={setShow}
            options={[
              { value: "all", label: "All notes" },
              { value: "favourites", label: "Favourites" },
            ]}
            className="mb-4 max-w-sm"
          />
          {opened.length > 0 ? (
            <ul className="grid gap-3 sm:grid-cols-2">
              {opened.map((note) => (
                <li key={note.id} className="relative">
                  <button
                    type="button"
                    onClick={() => open(note)}
                    className="flex h-full w-full flex-col rounded-2xl border border-border/70 bg-card p-5 pr-14 text-left shadow-card outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
                  >
                    <span className="text-[0.8125rem] text-muted-foreground">{note.sent}</span>
                    <span className="font-display mt-0.5 text-[1.35rem] leading-tight font-semibold break-words">
                      {note.title ?? messageKindLabel(note.kind)}
                    </span>
                    <span className="mt-1.5 line-clamp-3 text-sm break-words text-muted-foreground">
                      {note.body}
                    </span>
                  </button>
                  <FavouriteButton
                    note={note}
                    onToggle={() => favourite(() => setNoteFavourite(note.id, !note.is_favourite))}
                    className="absolute top-2.5 right-2.5"
                  />
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              art={<Heart className="size-12 text-rose" strokeWidth={1.5} aria-hidden />}
              title="No favourites yet"
            >
              Tap the heart on a note you want to keep close.
            </EmptyState>
          )}
        </section>
      ) : null}

      <Sheet
        open={reading.open && letter !== null}
        onOpenChange={(value) => setReading((current) => ({ ...current, open: value }))}
        title={letter?.title ?? (letter ? messageKindLabel(letter.kind) : "Note")}
        description={letter ? `${from ? `From ${from}, ` : ""}${letter.sent}` : undefined}
      >
        {letter ? (
          <article>
            <Panda3D mood="idle" letter hint={false} spin={false} look={look} className="mx-auto mb-3 h-36 w-28" />
            <p className="font-display rounded-2xl bg-linear-to-b from-blush to-peach px-6 py-7 text-[1.45rem] leading-[1.45] font-semibold break-words whitespace-pre-wrap">
              {letter.body}
            </p>
            <div className="mt-4 flex items-center justify-between">
              <Button
                variant="ghost"
                onClick={() => favourite(() => setNoteFavourite(letter.id, !letter.is_favourite))}
                aria-pressed={letter.is_favourite}
              >
                <Heart className={cn(letter.is_favourite && "fill-rose text-rose")} aria-hidden />{" "}
                {letter.is_favourite ? "Kept close" : "Keep close"}
              </Button>
              <Button variant="ghost" className="text-muted-foreground" onClick={() => void remove(letter)}>
                <Trash2 aria-hidden /> Delete
              </Button>
            </div>
          </article>
        ) : null}
      </Sheet>
    </>
  );
}

function FavouriteButton({
  note,
  onToggle,
  className,
}: {
  note: DatedNote;
  onToggle: () => void;
  className?: string;
}) {
  return (
    <Button
      variant="ghost"
      size="icon"
      className={className}
      aria-pressed={note.is_favourite}
      aria-label={note.is_favourite ? "Remove from favourites" : "Add to favourites"}
      onClick={onToggle}
    >
      <Heart
        className={cn("size-5", note.is_favourite ? "fill-rose text-rose" : "text-muted-foreground")}
        aria-hidden
      />
    </Button>
  );
}
