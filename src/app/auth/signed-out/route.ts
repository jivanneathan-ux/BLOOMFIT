import { cookies } from "next/headers";
import { redirect } from "next/navigation";

/** Clears a session that no longer belongs to an account, then shows the sign-in page. */
export async function GET() {
  const store = await cookies();
  for (const { name } of store.getAll()) if (name.startsWith("sb-")) store.delete(name);
  redirect("/login");
}
