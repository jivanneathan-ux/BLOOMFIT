import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { safeNextPath } from "@/lib/auth/paths";
import { createClient } from "@/lib/supabase/server";

const TYPES: EmailOtpType[] = ["signup", "recovery", "email", "email_change", "invite", "magiclink"];

/** Where links in Supabase emails land. Works with both token hashes and PKCE codes. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const code = searchParams.get("code");
  const type = TYPES.find((entry) => entry === searchParams.get("type"));
  const next = type === "recovery" ? "/reset-password" : safeNextPath(searchParams.get("next"));

  const supabase = await createClient();
  const accepted =
    tokenHash && type
      ? !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error
      : code
        ? !(await supabase.auth.exchangeCodeForSession(code)).error
        : false;

  // A path without a host keeps her on the address she opened, where her new session is stored.
  if (accepted) redirect(next);
  redirect(`/login?notice=${next === "/reset-password" ? "reset-expired" : "link-expired"}`);
}
