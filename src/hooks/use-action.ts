"use client";

import { useCallback, useTransition } from "react";
import { toast } from "sonner";
import { useCelebrate } from "@/components/shared/celebration";
import type { ActionResult } from "@/lib/actions/result";

interface Options<T> {
  success?: string | ((data: T) => string | null);
  onSuccess?: (data: T) => void;
  /** Receives field messages. The toast is skipped when this returns true. */
  onError?: (message: string, fields?: Record<string, string>) => boolean | void;
  undo?: () => void;
}

/**
 * Runs a server action the same way everywhere: one pending flag, a kind message when
 * it fails, and a celebration when it earned something.
 */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const celebrate = useCelebrate();

  const run = useCallback(
    <T>(action: () => Promise<ActionResult<T>>, options: Options<T> = {}) => {
      startTransition(async () => {
        let result: ActionResult<T>;
        try {
          result = await action();
        } catch (error) {
          // Redirects travel as errors and must reach Next.js untouched.
          if (
            error &&
            typeof error === "object" &&
            "digest" in error &&
            String(error.digest).startsWith("NEXT_")
          )
            throw error;
          const offline = typeof navigator !== "undefined" && !navigator.onLine;
          result = {
            ok: false,
            message: offline
              ? "You're offline right now. Nothing was changed."
              : "Something interrupted that. Please try again.",
          };
        }
        if (!result) return;
        if (!result.ok) {
          const handled = options.onError?.(result.message, result.fields);
          if (!handled) toast.error(result.message);
          return;
        }
        const message =
          typeof options.success === "function" ? options.success(result.data) : options.success;
        if (message)
          toast.success(
            message,
            options.undo ? { action: { label: "Undo", onClick: options.undo } } : undefined,
          );
        options.onSuccess?.(result.data);
        celebrate.badges(result.earned);
      });
    },
    [celebrate],
  );

  return { run, pending };
}
