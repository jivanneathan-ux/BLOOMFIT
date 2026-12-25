"use client";

import * as React from "react";
import { AnimatePresence, motion, useDragControls, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import { Dialog } from "radix-ui";
import { useIsDesktop } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "md" | "lg";
  /** Keeps the heading for screen readers only. */
  hideTitle?: boolean;
}

/** A bottom sheet on phones that can be flicked away, and a centred dialog on larger screens. */
export function Sheet({
  open,
  onOpenChange,
  title,
  description,
  children,
  footer,
  size = "md",
  hideTitle,
}: SheetProps) {
  const isDesktop = useIsDesktop();
  const reduceMotion = useReducedMotion();
  const drag = useDragControls();
  const close = React.useRef(onOpenChange);

  React.useEffect(() => {
    close.current = onOpenChange;
  });

  // Next.js keeps recent pages alive in the background. Leaving one closes its sheet.
  React.useLayoutEffect(() => () => close.current(false), []);

  const hidden = reduceMotion
    ? { opacity: 0 }
    : isDesktop
      ? { opacity: 0, y: 24, scale: 0.98 }
      : { y: "105%" };
  const visible = reduceMotion ? { opacity: 1 } : isDesktop ? { opacity: 1, y: 0, scale: 1 } : { y: 0 };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-[#3a2432]/45 dark:bg-black/60"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
              />
            </Dialog.Overlay>
            <div className="pointer-events-none fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
              <Dialog.Content
                asChild
                forceMount
                {...(description ? {} : { "aria-describedby": undefined })}
                onOpenAutoFocus={(event) => {
                  // Opening the keyboard straight away hides half the sheet on a phone.
                  if (!isDesktop) {
                    event.preventDefault();
                    (event.currentTarget as HTMLElement | null)?.focus();
                  }
                }}
              >
                <motion.div
                  tabIndex={-1}
                  className={cn(
                    "pointer-events-auto flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-popover text-popover-foreground shadow-lift outline-none",
                    "sm:max-h-[86dvh] sm:rounded-3xl",
                    size === "lg" ? "sm:max-w-2xl" : "sm:max-w-md",
                  )}
                  initial={hidden}
                  animate={visible}
                  exit={hidden}
                  transition={{ type: "spring", damping: 34, stiffness: 340, mass: 0.9 }}
                  drag={isDesktop || reduceMotion ? false : "y"}
                  dragControls={drag}
                  dragListener={false}
                  dragConstraints={{ top: 0, bottom: 0 }}
                  dragElastic={{ top: 0, bottom: 0.7 }}
                  onDragEnd={(_, info) => {
                    if (info.offset.y > 110 || info.velocity.y > 550) onOpenChange(false);
                  }}
                >
                  <div
                    className="shrink-0 touch-none px-5 pt-2.5 pb-3 sm:touch-auto sm:px-7 sm:pt-6"
                    onPointerDown={(event) => {
                      if (!isDesktop && !(event.target as HTMLElement).closest("button")) drag.start(event);
                    }}
                  >
                    <div
                      className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-foreground/18 sm:hidden"
                      aria-hidden
                    />
                    <div className="flex items-start justify-between gap-3">
                      <div className={cn("min-w-0", hideTitle && "sr-only")}>
                        <Dialog.Title className="text-[1.45rem] leading-tight break-words sm:text-[1.7rem]">
                          {title}
                        </Dialog.Title>
                        {description ? (
                          <Dialog.Description className="mt-1 text-sm text-muted-foreground break-words">
                            {description}
                          </Dialog.Description>
                        ) : null}
                      </div>
                      <Dialog.Close className="ml-auto grid size-10 shrink-0 place-items-center rounded-full bg-foreground/6 text-muted-foreground transition-colors outline-none hover:bg-foreground/10 focus-visible:ring-4 focus-visible:ring-ring/35">
                        <X className="size-4.5" aria-hidden />
                        <span className="sr-only">Close</span>
                      </Dialog.Close>
                    </div>
                  </div>
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 sm:px-7">
                    {children}
                  </div>
                  {footer ? (
                    <div className="safe-bottom shrink-0 border-t border-border bg-popover px-5 pt-3 sm:px-7 sm:pb-5">
                      {footer}
                    </div>
                  ) : (
                    <div className="h-[env(safe-area-inset-bottom)] shrink-0 sm:hidden" />
                  )}
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}
