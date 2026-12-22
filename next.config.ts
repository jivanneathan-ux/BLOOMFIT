import type { NextConfig } from "next";

/** Extra hosts allowed to reach the dev server, such as a phone or a cloud preview. */
const devOrigins = process.env.DEV_ORIGINS?.split(",").map((origin) => origin.trim()).filter(Boolean) ?? [];

const nextConfig: NextConfig = {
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
