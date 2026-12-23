import type { MetadataRoute } from "next";
import { THEME_COLORS } from "./theme-script";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "BLOOMFIT",
    short_name: "BLOOMFIT",
    description: "Bloom into your strongest self.",
    lang: "en",
    start_url: "/home",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: THEME_COLORS.light,
    theme_color: THEME_COLORS.light,
    categories: ["health", "fitness", "lifestyle"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Add a meal", url: "/nutrition", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Drink water", url: "/water", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      {
        name: "Today's workout",
        url: "/workouts",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
