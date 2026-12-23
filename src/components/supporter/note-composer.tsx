"use client";

import { useState } from "react";
import { Send, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/field";
import { PillGroup } from "@/components/ui/segmented";
import { useAction } from "@/hooks/use-action";
import { sendNote } from "@/lib/actions/notes";
import { MESSAGE_KINDS, NOTE_IDEAS, type MessageKind } from "@/lib/encouragement";

const MAX = 4000;

export function NoteComposer({ name, connected }: { name: string; connected: boolean }) {
  const [kind, setKind] = useState<MessageKind>("encouragement");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [idea, setIdea] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const { run, pending } = useAction();
  const ideas = NOTE_IDEAS[kind];

  return (
    <Card className="bg-linear-to-b from-blush to-card">
      <CardHeader
        title={`Write to ${name}`}
        description={MESSAGE_KINDS.find((entry) => entry.kind === kind)?.hint}
      />
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => sendNote({ kind, title, body }), {
            success: connected ? "Sent with love 💌" : "Saved. It arrives as soon as you're connected.",
            onSuccess: () => {
              setTitle("");
              setBody("");
              setErrors({});
            },
            onError: (_, fields) => {
              setErrors(fields ?? {});
              return Boolean(fields);
            },
          });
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
          <Input value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field label="Your words" error={errors.body}>
          <Textarea
            value={body}
            maxLength={MAX}
            className="min-h-40"
            placeholder="Hey beautiful, I'm proud of you."
            onChange={(event) => setBody(event.target.value)}
          />
        </Field>
        <Button
          variant="ghost"
          size="sm"
          className="-mt-2 justify-self-start"
          onClick={() => {
            setBody(ideas[idea % ideas.length]);
            setIdea((current) => current + 1);
          }}
        >
          <Sparkles aria-hidden /> Give me an idea
        </Button>
        <Button type="submit" size="lg" pending={pending}>
          <Send aria-hidden /> Send note
        </Button>
      </form>
    </Card>
  );
}
