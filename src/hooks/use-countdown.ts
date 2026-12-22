"use client";

import { useEffect, useRef, useState } from "react";

/** The current time, refreshed while something is running. */
export function useNow(running: boolean, interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), interval);
    // Phones pause timers in the background, so the clock is corrected on return.
    const refresh = () => setNow(Date.now());
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [running, interval]);
  return now;
}

/** Milliseconds until a moment. Calls `onDone` once, saying whether it was noticed on time. */
export function useCountdown(endsAt: number | null, onDone: (onTime: boolean) => void) {
  const [now, setNow] = useState(() => Date.now());
  const finish = useRef(onDone);
  useEffect(() => {
    finish.current = onDone;
  });
  useEffect(() => {
    if (endsAt === null) return;
    const id = window.setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= endsAt) {
        window.clearInterval(id);
        finish.current(time - endsAt < 3000);
      }
    }, 200);
    return () => window.clearInterval(id);
  }, [endsAt]);
  return endsAt === null ? 0 : Math.max(0, endsAt - now);
}
