"use client";

import { useEffect } from "react";
import { registerWorker } from "@/lib/push-client";

/** Registers the worker that shows the offline page and receives reminders. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    registerWorker().catch(() => {
      // The app works without it. Only offline mode and reminders need it.
    });
  }, []);
  return null;
}
