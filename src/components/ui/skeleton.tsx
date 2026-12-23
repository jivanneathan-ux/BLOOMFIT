import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div aria-hidden className={cn("animate-shimmer rounded-lg bg-foreground/8", className)} {...props} />
  );
}

/** A page-shaped placeholder, announced once to screen readers. */
export function PageSkeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div role="status" className="grid gap-4">
      <span className="sr-only">Loading</span>
      {Array.from({ length: cards }, (_, index) => (
        <div key={index} className="rounded-2xl border border-border/70 bg-card p-6 shadow-card">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="mt-5 h-20 w-full" />
          <Skeleton className="mt-3 h-4 w-2/3" />
        </div>
      ))}
    </div>
  );
}
