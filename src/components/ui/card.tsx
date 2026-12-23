import * as React from "react";
import { cn } from "@/lib/utils";

function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn(
        "rounded-2xl border border-border/70 bg-card p-5 text-card-foreground shadow-card sm:p-6",
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-4 flex items-start justify-between gap-3", className)}>
      <div className="min-w-0">
        <h2 className="text-[1.45rem] leading-tight">{title}</h2>
        {description ? <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="-mt-1.5 -mr-2 flex shrink-0 items-center gap-1">{action}</div> : null}
    </header>
  );
}

export { Card, CardHeader };
