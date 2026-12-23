"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/confirm";
import { Field, Input } from "@/components/ui/field";
import { useAction } from "@/hooks/use-action";
import { disconnectPartner, saveDisplayName } from "@/lib/actions/settings";

/** The name she sees on his notes, and the way out of the connection. */
export function SupporterSettings({ name: saved, partner }: { name: string; partner: string | null }) {
  const [name, setName] = useState(saved);
  const [error, setError] = useState<string>();
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const disconnect = async () => {
    const sure = await confirm({
      title: `Disconnect from ${partner}?`,
      description: "You won't see anything she shared any more. She keeps the notes you sent.",
      confirmLabel: "Disconnect",
      danger: true,
    });
    if (sure) run(() => disconnectPartner(), { success: "Disconnected" });
  };
  return (
    <Card>
      <CardHeader title="Your name" description="She sees it on your notes" />
      <form
        noValidate
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => saveDisplayName(name), {
            success: "Saved",
            onSuccess: () => setError(undefined),
            onError: (message) => {
              setError(message);
              return true;
            },
          });
        }}
      >
        <Field label="Name" error={error} className="flex-1">
          <Input
            value={name}
            maxLength={60}
            autoComplete="given-name"
            onChange={(event) => setName(event.target.value)}
          />
        </Field>
        <Button type="submit" className="h-12" pending={pending} disabled={name.trim() === saved}>
          Save
        </Button>
      </form>
      {partner ? (
        <Button
          variant="ghost"
          size="sm"
          className="mt-4 -ml-3 h-auto min-h-10 max-w-full py-1.5 text-left whitespace-normal text-destructive"
          onClick={() => void disconnect()}
        >
          Disconnect from {partner}
        </Button>
      ) : null}
    </Card>
  );
}
