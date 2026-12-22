import { NextResponse, type NextRequest } from "next/server";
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

  const redirectTo = (path: string, query?: Record<string, string>) => {
    const url = request.nextUrl.clone();
    url.pathname = path.split("?")[0];
    url.search = query ? new URLSearchParams(query).toString() : (path.split("?")[1] ?? "");
    return NextResponse.redirect(url);
  };

  const supabase = await createClient();
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return redirectTo(next);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return redirectTo(next);
  }
  return redirectTo("/login", { notice: next === "/reset-password" ? "reset-expired" : "link-expired" });
}
