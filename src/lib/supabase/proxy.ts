import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_ANON_KEY, SUPABASE_URL, isSupabaseConfigured } from "@/lib/env";
import { safeNextPath } from "@/lib/auth/paths";
import { SESSION_UNKNOWN_HEADER, authCookieOptions } from "./cookies";

/** Pages anyone can open. Everything else needs a session. */
const PUBLIC_PATHS = ["/", "/login", "/register", "/forgot-password", "/offline"];
/** Pages that make no sense once signed in. */
const GUEST_ONLY_PATHS = ["/", "/login", "/register", "/forgot-password"];

/** The sign-in service answers in a fraction of a second. Left alone, the library would keep trying for 30. */
const PATIENCE_MS = 6_000;

const isPublic = (path: string) => PUBLIC_PATHS.includes(path) || path.startsWith("/auth/");

/**
 * Refreshes the session and sends people to the right door. This is a convenience,
 * not the security boundary: every page and action checks the session again, and
 * the database enforces row level security.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!isSupabaseConfigured) return response;

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookieOptions: authCookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Nothing may run between creating the client and this call.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const tooLate = new Promise<null>((resolve) => {
    timer = setTimeout(resolve, PATIENCE_MS, null);
  });
  const answer = await Promise.race([supabase.auth.getClaims(), tooLate]);
  clearTimeout(timer);
  const signedIn = Boolean(answer?.data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  // Out of reach is not signed out. The page explains it, and she stays signed in.
  if (!isPublic(pathname) && (answer === null || isAuthRetryableFetchError(answer.error))) {
    const headers = new Headers(request.headers);
    headers.set(SESSION_UNKNOWN_HEADER, "1");
    return NextResponse.next({ request: { headers }, headers: { "cache-control": "private, no-store" } });
  }

  const redirectTo = (path: string, query = "") => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = query;
    const redirect = NextResponse.redirect(url);
    // A refreshed session must survive the redirect, along with its no-store headers.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    for (const name of ["cache-control", "expires", "pragma"]) {
      const value = response.headers.get(name);
      if (value) redirect.headers.set(name, value);
    }
    return redirect;
  };

  if (!signedIn && !isPublic(pathname)) {
    const next = safeNextPath(`${pathname}${search}`);
    return redirectTo("/login", next === "/home" ? "" : `?next=${encodeURIComponent(next)}`);
  }
  if (signedIn && GUEST_ONLY_PATHS.includes(pathname)) return redirectTo("/home");

  // No copy of a private page may stay behind, or the back button would show it after signing out.
  // Email links are as private: their answer carries a new session.
  if (!isPublic(pathname) || pathname.startsWith("/auth/"))
    response.headers.set("cache-control", "private, no-store");
  return response;
}
