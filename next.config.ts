import type { NextConfig } from "next";

/** Extra hosts allowed to reach the dev server, such as a phone or a cloud preview. */
const devOrigins =
  process.env.DEV_ORIGINS?.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean) ?? [];

const isProduction = process.env.NODE_ENV === "production";
/** A production build tried over plain http on your own computer, see .env.example. */
const isLocalTrial = process.env.ALLOW_INSECURE_COOKIES === "true";
const supabaseOrigin = URL.canParse(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "")
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin
  : "";

/**
 * The browser only ever talks to this app. Private photos are the one exception: they
 * come from storage through signed links. Inline scripts are needed by the static shell,
 * which cannot carry a nonce.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseOrigin}`.trim(),
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isLocalTrial ? [] : ["frame-ancestors 'none'", "upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), browsing-topics=()" },
  ...(isProduction ? [{ key: "Content-Security-Policy", value: contentSecurityPolicy }] : []),
  ...(isProduction && !isLocalTrial ? [{ key: "X-Frame-Options", value: "DENY" }] : []),
];

const nextConfig: NextConfig = {
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  agentRules: false,
  devIndicators: false,
  allowedDevOrigins: devOrigins,
  experimental: {
    agentUpgrade: false,
    serverActions: {
      // Room for a photo that was already resized on the phone. Vercel's own limit is 4.5 MB.
      bodySizeLimit: "4.4mb",
      allowedOrigins: devOrigins,
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
