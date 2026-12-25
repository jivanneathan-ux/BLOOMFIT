"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { Download, KeyRound, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Notice, PasswordField, SubmitButton } from "@/components/auth/auth-form";
import { SignOutButton } from "@/components/profile/sign-out-button";
import { clearSessions } from "@/components/workouts/player/storage";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { changePassword } from "@/lib/actions/auth";
import { deleteAccount } from "@/lib/actions/settings";

export function AccountCard({ email, deletes }: { email: string | null; deletes: string }) {
  const [password, setPassword] = useState({ open: false, run: 0 });
  const [removing, setRemoving] = useState({ open: false, run: 0 });
  return (
    <Card>
      <CardHeader title="Account" description={email ?? undefined} />
      <div className="grid gap-2">
        <Button
          variant="soft"
          onClick={() => setPassword((current) => ({ open: true, run: current.run + 1 }))}
        >
          <KeyRound aria-hidden /> Change password
        </Button>
        <Button variant="soft" asChild>
          <a href="/api/export">
            <Download aria-hidden /> Download my data
          </a>
        </Button>
        <p className="text-[0.8125rem] text-muted-foreground">
          A JSON copy of your records — meals, workouts, measurements, habits, water and notes. Progress
          photos stay in your gallery and aren&apos;t part of the file.
        </p>
        <SignOutButton className="h-11" />
        <Button
          variant="ghost"
          className="text-destructive"
          onClick={() => setRemoving((current) => ({ open: true, run: current.run + 1 }))}
        >
          <Trash2 aria-hidden /> Delete my account
        </Button>
      </div>
      <Sheet
        open={password.open}
        onOpenChange={(open) => setPassword((current) => ({ ...current, open }))}
        title="Change password"
        description="Other phones and computers will be signed out."
      >
        <PasswordForm
          key={password.run}
          onDone={() => setPassword((current) => ({ ...current, open: false }))}
        />
      </Sheet>
      <Sheet
        open={removing.open}
        onOpenChange={(open) => setRemoving((current) => ({ ...current, open }))}
        title="Delete my account"
        description={deletes}
      >
        <DeleteForm key={removing.run} />
      </Sheet>
    </Card>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const [state, action, pending] = useActionState(changePassword, null);
  const fields = state && !state.ok ? (state.fields ?? {}) : {};
  const saved = state?.ok === true;
  useEffect(() => {
    if (!saved) return;
    toast.success("Your password is changed");
    onDone();
    // Runs once, when the save succeeds.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);
  return (
    <form action={action} className="grid gap-4" noValidate>
      {state && !state.ok && Object.keys(fields).length === 0 ? <Notice>{state.message}</Notice> : null}
      <PasswordField label="Current password" name="current" error={fields.current} />
      <PasswordField
        label="New password"
        error={fields.password}
        autoComplete="new-password"
        hint="At least 8 characters"
      />
      <PasswordField
        label="New password again"
        name="confirm"
        error={fields.confirm}
        autoComplete="new-password"
      />
      <SubmitButton pending={pending}>Change password</SubmitButton>
    </form>
  );
}

function DeleteForm() {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        startTransition(async () => {
          const result = await deleteAccount(value).catch(() => null);
          if (!result?.ok) {
            setError(result?.message ?? "Something interrupted that. Please try again.");
            return;
          }
          clearSessions();
          window.location.replace(new URL("/", window.location.origin));
        });
      }}
    >
      <Field label='Type "DELETE" to confirm' error={error}>
        <Input
          value={value}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setValue(event.target.value)}
        />
      </Field>
      <Button type="submit" variant="danger" size="lg" pending={pending}>
        Delete for good
      </Button>
    </form>
  );
}
