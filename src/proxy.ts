import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Everything except static files and the scheduled job, which has its own secret.
    "/((?!_next/static|_next/image|api/reminders|manifest.webmanifest|sw.js|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|woff2)$).*)",
  ],
};
