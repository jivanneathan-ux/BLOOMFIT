"use client";

import { useEffect } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * Loads the address in the bar again, by itself once the connection is back. A full reload
 * also helps when the app was updated while it was open.
 */
export function RetryButton() {
  useEffect(() => {
    const reload = () => window.location.reload();
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, []);
  return (
    <Button size="lg" onClick={() => window.location.reload()}>
      <RotateCw aria-hidden /> Try again
    </Button>
  );
}
