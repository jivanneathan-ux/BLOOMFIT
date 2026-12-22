import { NextResponse, type NextRequest } from "next/server";

/** Clears a session that no longer belongs to an account, then shows the sign-in page. */
export async function GET(request: NextRequest) {
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  const response = NextResponse.redirect(url);
  for (const { name } of request.cookies.getAll()) if (name.startsWith("sb-")) response.cookies.delete(name);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
