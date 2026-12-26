"use client";

import { useEffect, useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { Panda3D } from "@/components/shared/panda-3d";
import { PillGroup } from "@/components/ui/segmented";
import { useAction } from "@/hooks/use-action";
import { sendNote } from "@/lib/actions/notes";
import { MESSAGE_KINDS, NOTE_IDEAS, NOTE_QUICK_PHRASES, type MessageKind } from "@/lib/encouragement";

const MAX = 4000;

/** A local datetime-local value such as tomorrow at nine in the morning. */
function localInput(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function tomorrowAtNine() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(9, 0, 0, 0);
  return localInput(date);
}

export function NoteComposer({
  name,
  connected,
  initialNote,
}: {
  name: string;
  connected: boolean;
  /** A celebration draft handed over from the shared summary, ready to make his own. */
  initialNote?: string;
}) {
  const [kind, setKind] = useState<MessageKind>("encouragement");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState(initialNote ?? "");
  const [justSent, setJustSent] = useState<string | null>(null);

  useEffect(() => {
    // The draft now lives in the textarea; take it out of the address bar
    // without a navigation, which would remount this form empty.
    if (initialNote) window.history.replaceState({}, "", "/supporter#write-note");
  }, [initialNote]);
  const [idea, setIdea] = useState(0);
  const [when, setWhen] = useState<"now" | "later">("now");
  const [deliverAt, setDeliverAt] = useState(tomorrowAtNine);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  const ideas = NOTE_IDEAS[kind];
  const scheduledFor =
    when === "later"
      ? new Date(deliverAt).toLocaleString(undefined, {
          weekday: "short",
          day: "numeric",
          month: "short",
          hour: "numeric",
          minute: "2-digit",
        })
      : null;

  const addPhrase = (phrase: string) =>
    setBody((current) => {
      const separator = current === "" || /\s$/.test(current) ? "" : " ";
      return `${current}${separator}${phrase}`.slice(0, MAX);
    });

  return (
    <Card id="write-note" className="scroll-mt-24 bg-linear-to-b from-blush to-card">
      <CardHeader
        title={`Write to ${name}`}
        description={MESSAGE_KINDS.find((entry) => entry.kind === kind)?.hint}
      />
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(
            () =>
              sendNote({
                kind,
                title,
                body,
                deliver_at: when === "later" ? new Date(deliverAt).toISOString() : null,
              }),
            {
              success: scheduledFor
                ? `Scheduled. It will arrive ${scheduledFor}.`
                : connected
                  ? "Sent with love 💌"
                  : "Saved. It arrives as soon as you're connected.",
              onSuccess: () => {
                setJustSent(
                  scheduledFor
                    ? `Pinky has it tucked safely. She'll deliver it ${scheduledFor}.`
                    : connected
                      ? "Sent with love. Pinky is on her way to her."
                      : "Saved. Pinky will pass it on as soon as you're connected.",
                );
                setTitle("");
                setBody("");
                setErrors({});
                setWhen("now");
                setDeliverAt(tomorrowAtNine());
              },
              onError: (_, fields) => {
                setErrors(fields ?? {});
                return Boolean(fields);
              },
            },
          );
        }}
      >
        <PillGroup
          label="Kind of note"
          value={kind}
          onChange={(next) => {
            setKind(next);
            setIdea(0);
          }}
          options={MESSAGE_KINDS.map((entry) => ({ value: entry.kind, label: entry.label }))}
        />
        <Field label="Title" optional error={errors.title}>
          <Input
            value={title}
            maxLength={120}
            onChange={(event) => {
              setTitle(event.target.value);
              setJustSent(null);
            }}
          />
        </Field>
        <Field label="Your words" error={errors.body}>
          <Textarea
            value={body}
            maxLength={MAX}
            className="min-h-40"
            placeholder="Hey beautiful, I'm proud of you."
            onChange={(event) => {
              setBody(event.target.value);
              setJustSent(null);
            }}
          />
        </Field>
        <div className="-mt-1">
          <p className="mb-1.5 text-[0.8125rem] font-medium text-muted-foreground">Add a line</p>
          <div className="flex flex-wrap gap-1.5">
            {NOTE_QUICK_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => {
                  setJustSent(null);
                  addPhrase(phrase);
                }}
                className="rounded-full border border-border bg-card px-3 py-1 text-[0.8125rem] shadow-card transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
              >
                {phrase}
              </button>
            ))}
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="-mt-2 justify-self-start"
          onClick={() => {
            setJustSent(null);
            setBody(ideas[idea % ideas.length]);
            setIdea((current) => current + 1);
          }}
        >
          <Sparkles aria-hidden /> Give me an idea
        </Button>
        <PillGroup
          label="When it arrives"
          value={when}
          onChange={setWhen}
          options={[
            { value: "now", label: "Now" },
            { value: "later", label: "Schedule it" },
          ]}
        />
        {when === "later" ? (
          <Field label="Arrives" error={errors.deliver_at}>
            <Input
              type="datetime-local"
              value={deliverAt}
              min={localInput(new Date())}
              onChange={(event) => setDeliverAt(event.target.value)}
            />
          </Field>
        ) : null}
        <Button type="submit" size="lg" pending={pending}>
          <Send aria-hidden /> {when === "later" ? "Schedule note" : "Send note"}
        </Button>
      </form>
      {justSent ? (
        <div className="mt-5 flex items-center gap-3 rounded-2xl bg-linear-to-br from-blush to-lavender p-4">
          <Panda3D mood="cheer" letter hint={false} spin={false} className="h-32 w-28 shrink-0" />
          <p className="min-w-0 text-sm leading-snug font-medium">{justSent}</p>
        </div>
      ) : null}
    </Card>
  );
}
