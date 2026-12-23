import { BloomMark } from "@/components/illustrations/flower";
import { cn } from "@/lib/utils";

export function Logo({ className, markClassName }: { className?: string; markClassName?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 font-display text-2xl leading-none font-semibold tracking-[0.04em]",
        className,
      )}
    >
      <BloomMark className={cn("size-8", markClassName)} />
      BLOOMFIT
    </span>
  );
}
