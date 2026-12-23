"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { signIn } from "@/lib/actions/auth";
import { AuthHeading, EmailField, Notice, PasswordField, SubmitButton, useAuthForm } from "./auth-form";

const NOTICES: Record<string, string> = {
  "link-expired": "That link has expired or was already used. Please sign in, or ask for a new one.",
  "reset-expired": "That reset link has expired. You can ask for a fresh one below.",
  "account-deleted": "Your account and everything in it has been deleted.",
};

export function LoginForm() {
  const params = useSearchParams();
  const { formAction, pending, message, fields } = useAuthForm(signIn);
  const notice = NOTICES[params.get("notice") ?? ""];

  return (
    <>
      <AuthHeading title="Welcome back">Your garden missed you.</AuthHeading>
      <form action={formAction} className="grid gap-4" noValidate>
        {message ? <Notice>{message}</Notice> : notice ? <Notice tone="info">{notice}</Notice> : null}
        <input type="hidden" name="next" value={params.get("next") ?? ""} />
        <EmailField error={fields.email} />
        <PasswordField
          error={fields.password}
          aside={
            <Link
              href="/forgot-password"
              className="-my-2 py-2 text-[0.8125rem] font-semibold text-rose-ink underline-offset-4 hover:underline"
            >
              Forgot it?
            </Link>
          }
        />
        <SubmitButton pending={pending}>Sign in</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Have an invitation?{" "}
        <Link href="/register" className="font-semibold text-rose-ink underline-offset-4 hover:underline">
          Create your account
        </Link>
      </p>
    </>
  );
}
