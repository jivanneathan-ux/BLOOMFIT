"use client";

import { useEffect } from "react";
import { THEME_COLORS, THEME_STORAGE_KEY } from "@/app/theme-script";
import type { Theme } from "@/lib/validation/schemas";

/** Applies the theme saved in her profile and follows the phone when set to automatic. */
export function ThemeSync({ theme }: { theme: Theme }) {
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const night = theme === "night" || (theme === "auto" && query.matches);
      if (night) document.documentElement.setAttribute("data-theme", "night");
      else document.documentElement.removeAttribute("data-theme");
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", night ? THEME_COLORS.night : THEME_COLORS.light);
    };
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Private browsing can refuse storage. The theme still applies to this visit.
    }
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [theme]);
  return null;
}
