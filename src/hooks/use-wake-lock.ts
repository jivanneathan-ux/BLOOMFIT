"use client";

import { useEffect } from "react";

/** Keeps the screen on during a workout, where the browser allows it. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let left = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (left) void next.release();
        else lock = next;
      } catch {
        // Low battery mode refuses this, and the workout works without it.
      }
    };
    void request();
    document.addEventListener("visibilitychange", request);
    return () => {
      left = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release();
    };
  }, [active]);
}
