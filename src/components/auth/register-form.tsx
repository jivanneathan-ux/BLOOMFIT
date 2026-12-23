"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { checkInvitation, signUp } from "@/lib/actions/auth";
import { AuthHeading, EmailField, Notice, PasswordField, SubmitButton, useAuthForm } from "./auth-form";

/** Two short steps: the invitation first, so she is greeted properly, then the account. */
export function RegisterForm() {
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code") ?? "");
  const [role, setRole] = useState<"primary" | "supporter" | null>(null);
  const [codeError, setCodeError] = useState<string>();
  const [checking, startChecking] = useTransition();
  const { state, formAction, pending, message, fields } = useAuthForm(signUp);

  if (state?.ok) {
    return (
      <div className="text-center">
        <MailCheck className="mx-auto size-12 text-rose-ink" strokeWidth={1.4} aria-hidden />
        <AuthHeading title="Check your inbox">
          We sent a link to <strong className="font-semibold text-foreground">{state.data}</strong>. Open it
          on this device to finish.
        </AuthHeading>
        <Button asChild variant="soft" className="w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  if (!role) {
    return (
      <>
        <AuthHeading title="You're invited">Enter the code you were given to open the door.</AuthHeading>
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            startChecking(async () => {
              const result = await checkInvitation(code);
              if (result.ok) {
                setCodeError(undefined);
                setRole(result.data);
              } else setCodeError(result.message);
            });
          }}
          noValidate
        >
          <Field label="Invitation code" error={codeError}>
            <Input
              name="invite_code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              className="text-center font-semibold tracking-[0.14em]"
              required
            />
          </Field>
          <SubmitButton pending={checking}>Continue</SubmitButton>
        </form>
        <SignInLink />
      </>
    );
  }

  return (
    <>
      <AuthHeading title={role === "primary" ? "Hello, beautiful" : "Hello, you"}>
        {role === "primary"
          ? "Everything is ready for you. Just choose how you'd like to sign in."
          : "This account is for sending notes and cheering her on."}
      </AuthHeading>
      <form action={formAction} className="grid gap-4" noValidate>
        {message ? <Notice>{message}</Notice> : null}
        <input type="hidden" name="invite_code" value={code} />
        <Field
          label="Your name"
          optional={role === "primary"}
          error={fields.display_name}
          hint={role === "primary" ? "Leave this empty to keep the name that was chosen for you." : undefined}
        >
          <Input name="display_name" autoComplete="given-name" maxLength={60} />
        </Field>
        <EmailField error={fields.email} />
        <PasswordField error={fields.password} hint="At least 8 characters" autoComplete="new-password" />
        <SubmitButton pending={pending}>Create my account</SubmitButton>
      </form>
      <SignInLink />
    </>
  );
}

const SignInLink = () => (
  <p className="mt-6 text-center text-sm text-muted-foreground">
    Already have an account?{" "}
    <Link href="/login" className="font-semibold text-rose-ink underline-offset-4 hover:underline">
      Sign in
    </Link>
  </p>
);
