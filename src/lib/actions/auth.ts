"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { safeNextPath } from "@/lib/auth/paths";
import { requireViewer } from "@/lib/auth/viewer";
import { isSupabaseConfigured } from "@/lib/env";
import { getSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";
import {
  changePasswordSchema,
  forgotSchema,
  inviteCode,
  loginSchema,
  registerSchema,
  resetSchema,
} from "@/lib/validation/schemas";
import type { ActionResult } from "./result";
import { done, failure, invalid, success } from "./support";

const NOT_CONFIGURED = "BLOOMFIT isn't connected to its database yet. See the setup guide.";
const OUT_OF_REACH = "We couldn't reach the sign-in service just now. Please try again in a moment.";
const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

export type FormState = ActionResult<string | null> | null;

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return failure(NOT_CONFIGURED);
  const parsed = loginSchema.safeParse({ email: text(form, "email"), password: text(form, "password") });
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed")
      return failure("Please confirm your email first. The link is in your inbox.");
    if (error.status === 429) return failure("That's a lot of tries. Take a short break and try again.");
    if (error.status === 400 || error.code === "invalid_credentials")
      return failure("That email and password don't match. Please try again.");
    return failure(OUT_OF_REACH);
  }
  redirect(safeNextPath(form.get("next")));
}

/** Tells the sign-up page whose invitation this is, before anything is created. */
export async function checkInvitation(code: string): Promise<ActionResult<"primary" | "supporter">> {
  if (!isSupabaseConfigured) return failure(NOT_CONFIGURED);
  const parsed = inviteCode.safeParse(code);
  if (!parsed.success) return invalid(parsed.error);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("check_invite", { p_code: parsed.data });
  if (error) return failure("We couldn't check that code just now. Please try again.");
  const result = data as { valid?: boolean; role?: "primary" | "supporter" } | null;
  if (!result?.valid || !result.role)
    return failure("That invitation isn't valid, or it has already been used.");
  return success(result.role);
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return failure(NOT_CONFIGURED);
  const parsed = registerSchema.safeParse({
    invite_code: text(form, "invite_code"),
    display_name: text(form, "display_name"),
    email: text(form, "email"),
    password: text(form, "password"),
  });
  if (!parsed.success) return invalid(parsed.error);

  const { email, password, invite_code, display_name } = parsed.data;
  const invitation = await checkInvitation(invite_code);
  if (!invitation.ok) return failure(invitation.message, { invite_code: invitation.message });

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { invite_code, ...(display_name ? { display_name } : {}) },
      emailRedirectTo: `${getSiteUrl()}/auth/confirm`,
    },
  });
  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists")
      return failure("There's already an account with that email. Try signing in instead.");
    if (error.code === "weak_password")
      return failure("Please choose a stronger password.", { password: "Please choose a stronger password" });
    if (error.status === 429) return failure("Too many tries for now. Please wait a few minutes.");
    return failure("We couldn't create your account. Please check your details and try again.");
  }
  if (data.session) redirect("/home");
  return success(email);
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return failure(NOT_CONFIGURED);
  const parsed = forgotSchema.safeParse({ email: text(form, "email") });
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getSiteUrl()}/auth/confirm?next=/reset-password`,
  });
  // The answer is the same whether or not the address has an account.
  if (error?.status === 429)
    return failure("An email was requested just now. Please wait a minute and try again.");
  if (error) {
    console.error("[bloomfit] password reset email", error.code, error.message);
    return failure("We couldn't send the email. Please ask the person who invited you for help.");
  }
  return success(parsed.data.email);
}

export async function resetPassword(_: FormState, form: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse({ password: text(form, "password"), confirm: text(form, "confirm") });
  if (!parsed.success) return invalid(parsed.error);

  const supabase = await createClient();
  const { data, error: unknown } = await supabase.auth.getClaims();
  if (isAuthRetryableFetchError(unknown)) return failure(OUT_OF_REACH);
  if (!cameFromEmailLink(data?.claims?.amr))
    return failure("This reset link has expired. Please ask for a new one.");
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return failure("That's already your password. Choose a new one.");
    if (error.code === "weak_password") return failure("Please choose a stronger password.");
    if (isAuthRetryableFetchError(error)) return failure(OUT_OF_REACH);
    return failure("We couldn't change your password. Please ask for a new link.");
  }
  redirect("/home");
}

const LINK_MINUTES = 60;

/**
 * A session opened with a password may not set a new one here, or anyone holding an
 * unlocked phone could take over the account. Only a recent email link may.
 */
function cameFromEmailLink(methods: unknown) {
  if (!Array.isArray(methods)) return false;
  const since = Date.now() / 1000 - LINK_MINUTES * 60;
  return methods.some(
    (entry) => ["otp", "recovery", "magiclink"].includes(entry?.method) && Number(entry?.timestamp) > since,
  );
}

/** While signed in. Asks for the current password, so a borrowed phone is not enough. */
export async function changePassword(_: FormState, form: FormData): Promise<FormState> {
  const viewer = await requireViewer();
  const parsed = changePasswordSchema.safeParse({
    current: text(form, "current"),
    password: text(form, "password"),
    confirm: text(form, "confirm"),
  });
  if (!parsed.success) return invalid(parsed.error);
  if (!viewer.email) return failure("Please sign in again first.");

  const check = await viewer.supabase.auth.signInWithPassword({
    email: viewer.email,
    password: parsed.data.current,
  });
  if (isAuthRetryableFetchError(check.error)) return failure(OUT_OF_REACH);
  if (check.error) {
    const message =
      check.error.status === 429
        ? "Too many tries for now. Please wait a little."
        : "That isn't your current password";
    return failure(message, { current: message });
  }
  const { error } = await viewer.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return failure("That's already your password. Choose a new one.");
    if (error.code === "weak_password") return failure("Please choose a stronger password.");
    return failure("We couldn't change your password. Please try again in a moment.");
  }
  await viewer.supabase.auth.signOut({ scope: "others" });
  return done();
}

/**
 * The client follows this with a full page load, so nothing private stays in the
 * browser's memory after signing out.
 */
export async function signOut(): Promise<ActionResult> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  await clearSessionCookies();
  return done();
}

async function clearSessionCookies() {
  const store = await cookies();
  for (const { name } of store.getAll()) if (name.startsWith("sb-")) store.delete(name);
}
