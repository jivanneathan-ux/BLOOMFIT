/** Only ever redirects inside the app. Rejects absolute, protocol-relative and odd URLs. */
export function safeNextPath(value: unknown, fallback = "/home"): string {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.includes("\\") || /[\u0000-\u001f]/.test(value)) return fallback;
  const path = value.split(/[?#]/)[0];
  if (path === "/" || path.startsWith("/auth/") || ["/login", "/register"].includes(path)) return fallback;
  return value;
}
