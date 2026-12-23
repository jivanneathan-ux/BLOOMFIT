"use client";

import { useActionState, useId, useState, type ComponentProps, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Label } from "@/components/ui/field";
import type { FormState } from "@/lib/actions/auth";

export type AuthAction = (state: FormState, form: FormData) => Promise<FormState>;

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mb-6 text-center">
      <h1 className="text-[2.1rem] leading-tight">{title}</h1>
      {children ? <p className="mt-1.5 text-sm text-muted-foreground">{children}</p> : null}
    </header>
  );
}

export function Notice({ tone = "error", children }: { tone?: "error" | "info"; children: ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={
        tone === "error"
          ? "rounded-xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
          : "rounded-xl bg-accent px-4 py-3 text-sm font-medium text-accent-foreground"
      }
    >
      {children}
    </p>
  );
}

export function useAuthForm(action: AuthAction) {
  const [state, formAction, pending] = useActionState(action, null);
  const failed = state && !state.ok ? state : null;
  const fields = failed?.fields ?? {};
  // A message that already stands next to its field is not repeated above the form.
  const message = failed && !Object.values(fields).includes(failed.message) ? failed.message : undefined;
  return { state, formAction, pending, message, fields };
}

export function EmailField({ error, defaultValue }: { error?: string; defaultValue?: string }) {
  return (
    <Field label="Email" error={error}>
      <Input
        name="email"
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        spellCheck={false}
        defaultValue={defaultValue}
        required
      />
    </Field>
  );
}

export function PasswordField({
  label = "Password",
  name = "password",
  error,
  hint,
  autoComplete = "current-password",
  aside,
}: {
  label?: string;
  name?: string;
  error?: string;
  hint?: string;
  autoComplete?: ComponentProps<"input">["autoComplete"];
  aside?: ReactNode;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {aside}
      </div>
      <div className="relative">
        <Input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          className="pr-13"
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${id}-help` : undefined}
          required
        />
        <button
          type="button"
          onClick={() => setVisible((shown) => !shown)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute top-0 right-0 grid size-12 place-items-center rounded-lg text-muted-foreground outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
        >
          <Icon className="size-4.5" aria-hidden />
        </button>
      </div>
      {error || hint ? (
        <p
          id={`${id}-help`}
          role={error ? "alert" : undefined}
          className={
            error ? "text-[0.8125rem] font-medium text-destructive" : "text-[0.8125rem] text-muted-foreground"
          }
        >
          {error ?? hint}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <Button type="submit" size="lg" className="mt-1 w-full" pending={pending}>
      {children}
    </Button>
  );
}
