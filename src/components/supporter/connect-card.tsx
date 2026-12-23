"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { useAction } from "@/hooks/use-action";
import { acceptInvite } from "@/lib/actions/settings";

/** For a supporter whose account is not connected yet, or was disconnected. */
export function ConnectCard() {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const { run, pending } = useAction();
  return (
    <Card>
      <CardHeader
        title="Not connected yet"
        description="Your notes are kept and arrive once you're connected. If she created an invitation for you, enter its code here."
      />
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(() => acceptInvite(code), {
            success: "You're connected 💕",
            onError: (message) => {
              setError(message);
              return true;
            },
          });
        }}
      >
        <Field label="Invitation code" error={error}>
          <Input
            value={code}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setCode(event.target.value)}
          />
        </Field>
        <Button type="submit" pending={pending}>
          Connect
        </Button>
      </form>
    </Card>
  );
}
