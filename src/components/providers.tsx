"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { CelebrationProvider } from "@/components/shared/celebration";
import { ConfirmProvider } from "@/components/ui/confirm";
import { Toaster } from "@/components/ui/toaster";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <ConfirmProvider>
        <CelebrationProvider>{children}</CelebrationProvider>
      </ConfirmProvider>
      <Toaster />
    </MotionConfig>
  );
}
