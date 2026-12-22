import type { Badge } from "@/lib/rewards";

export type ActionResult<T = null> =
  | { ok: true; data: T; earned: Badge[] }
  /** `temporary` means the same request can succeed later, for example after an outage. */
  | { ok: false; message: string; fields?: Record<string, string>; temporary?: boolean };
