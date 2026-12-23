import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One kind sentence in the middle of the screen: no signal, no such page, a small hiccup. */
export function PageMessage({
  art,
  title,
  children,
  action,
  className,
}: {
  art: ReactNode;
  title: string;
  children: ReactNode;
  action: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("grid min-h-[75dvh] place-items-center px-3 py-8 text-center", className)}>
      <div className="max-w-sm">
        {art}
        <h1 className="mt-6 text-4xl leading-tight">{title}</h1>
        <p className="mt-2 mb-7 text-muted-foreground">{children}</p>
        {action}
      </div>
    </div>
  );
}

/** The same message without the app around it. */
export const FULL_PAGE = "grid min-h-dvh bg-linear-to-b from-hero-from via-hero-via to-background px-4";
