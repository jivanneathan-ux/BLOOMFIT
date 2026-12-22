import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** An invitation to begin, never a reminder of what is missing. */
export function EmptyState({
  art,
  title,
  children,
  action,
  className,
}: {
  art?: ReactNode;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-4 py-8 text-center", className)}>
      {art ? <div className="mb-3">{art}</div> : null}
      <h3 className="text-2xl leading-tight">{title}</h3>
      {children ? <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">{children}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
