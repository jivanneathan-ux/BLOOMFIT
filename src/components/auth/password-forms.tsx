"use client";

import Link from "next/link";
import { MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requestPasswordReset, resetPassword } from "@/lib/actions/auth";
import { AuthHeading, EmailField, Notice, PasswordField, SubmitButton, useAuthForm } from "./auth-form";

export function ForgotPasswordForm() {
  const { state, formAction, pending, message, fields } = useAuthForm(requestPasswordReset);
  if (state?.ok) {
    return (
      <div className="text-center">
        <MailCheck className="mx-auto size-12 text-rose-ink" strokeWidth={1.4} aria-hidden />
        <AuthHeading title="Check your inbox">
          If <strong className="font-semibold text-foreground">{state.data}</strong> has an account, a reset
          link is on its way. Open it on this device.
        </AuthHeading>
        <Button asChild variant="soft" className="w-full">
          <Link href="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }
  return (
    <>
      <AuthHeading title="Forgot your password?">
        It happens. We&apos;ll email you a link to choose a new one.
      </AuthHeading>
      <form action={formAction} className="grid gap-4" noValidate>
        {message ? <Notice>{message}</Notice> : null}
        <EmailField error={fields.email} />
        <SubmitButton pending={pending}>Send the link</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-semibold text-rose-ink underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </>
  );
}

export function ResetPasswordForm() {
  const { formAction, pending, message, fields } = useAuthForm(resetPassword);
  return (
    <>
      <AuthHeading title="A fresh start">Choose a new password and you&apos;re back in.</AuthHeading>
      <form action={formAction} className="grid gap-4" noValidate>
        {message ? <Notice>{message}</Notice> : null}
        <PasswordField
          label="New password"
          error={fields.password}
          hint="At least 8 characters"
          autoComplete="new-password"
        />
        <PasswordField label="Once more" name="confirm" error={fields.confirm} autoComplete="new-password" />
        <SubmitButton pending={pending}>Save and continue</SubmitButton>
      </form>
    </>
  );
}
