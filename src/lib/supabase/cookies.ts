import type { CookieOptionsWithName } from "@supabase/ssr";

/**
 * BLOOMFIT only talks to Supabase from the server, so the session cookies can be
 * HttpOnly. Scripts in the page can never read them.
 */
export const authCookieOptions: CookieOptionsWithName = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production" && process.env.ALLOW_INSECURE_COOKIES !== "true",
  sameSite: "lax",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
};

/** Added to the request by the proxy when the sign-in service could not be reached. */
export const SESSION_UNKNOWN_HEADER = "x-bloomfit-session-unknown";
