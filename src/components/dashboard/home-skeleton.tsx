import { Skeleton } from "@/components/ui/skeleton";

/** Same shape as the dashboard, so nothing jumps when the real numbers arrive. */
export function HomeSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading your day</span>
      <div className="relative">
        <div
          className="pointer-events-none absolute -inset-x-4 -top-1 -bottom-24 -z-10 bg-linear-to-b from-hero-from via-hero-via to-background sm:-inset-x-6 lg:hidden"
          aria-hidden
        />
        <div className="safe-top flex items-center justify-between lg:pt-10">
          <Skeleton className="size-12 rounded-full" />
          <Skeleton className="h-11 w-24 rounded-full lg:hidden" />
        </div>
        <Skeleton className="mt-6 h-4 w-36" />
        <Skeleton className="mt-3 h-11 w-60" />
        <Skeleton className="mt-2 h-11 w-44" />
        <Skeleton className="mt-4 mb-10 h-4 w-52" />
      </div>
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        {["lg:col-span-7", "lg:col-span-5", "lg:col-span-5", "lg:col-span-7"].map((span, index) => (
          <div
            key={index}
            className={`h-60 rounded-2xl border border-border/70 bg-card p-6 shadow-card ${span}`}
          >
            <Skeleton className="h-6 w-36" />
            <Skeleton className="mt-6 h-24 w-full" />
            <Skeleton className="mt-4 h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  );
}
