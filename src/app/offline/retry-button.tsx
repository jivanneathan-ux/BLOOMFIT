"use client";

import { useEffect } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

/** This page is shown under the address she asked for, so reloading goes there. */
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
