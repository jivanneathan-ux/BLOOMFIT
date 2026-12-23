"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="top-center"
      offset={{ top: "max(1rem, env(safe-area-inset-top))" }}
      mobileOffset={{ top: "max(0.75rem, env(safe-area-inset-top))", left: 16, right: 16 }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-xl border border-border bg-popover px-4 py-3.5 font-sans text-popover-foreground shadow-lift",
          title: "text-sm font-semibold",
          description: "text-[0.8125rem] text-muted-foreground",
          icon: "shrink-0 text-rose-ink [&_svg]:size-5",
          actionButton:
            "ml-auto shrink-0 rounded-full bg-secondary px-3.5 py-2 text-xs font-semibold text-secondary-foreground",
        },
      }}
    />
  );
}
