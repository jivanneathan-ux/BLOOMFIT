"use client";

import { useState } from "react";
import { BadgeIcon } from "@/components/shared/badge-icon";
import { badgeInfo } from "@/lib/rewards";
import { cn } from "@/lib/utils";

/**
 * A badge that turns over in 3D when tapped: the front is the badge as
 * before, the back tells what it was for and when she earned it.
 */
export function BadgeCard({
  badgeKey,
  count,
  periodLabel,
}: {
  badgeKey: string;
  count: number;
  periodLabel: string;
}) {
  const [flipped, setFlipped] = useState(false);
  const info = badgeInfo(badgeKey);

  return (
    <button
      type="button"
      aria-pressed={flipped}
      aria-label={`${info.title}. ${flipped ? "Showing what it means" : "Tap to see what it means"}`}
      onClick={() => setFlipped((current) => !current)}
      className="w-full cursor-pointer [perspective:700px]"
    >
      <span
        className={cn(
          "relative block h-40 transition-transform duration-500 [transform-style:preserve-3d] motion-reduce:transition-none",
          flipped && "[transform:rotateY(180deg)]",
        )}
      >
        <span className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-muted/50 px-2 [backface-visibility:hidden]">
          <span className="relative inline-block">
            <BadgeIcon badgeKey={badgeKey} className="mx-auto size-18" />
            {count > 1 ? (
              <span className="absolute -right-1 -bottom-1 rounded-full bg-primary px-1.5 py-0.5 text-xs font-bold text-primary-foreground ring-2 ring-card">
                ×{count}
              </span>
            ) : null}
          </span>
          <span className="mt-2 block font-sans text-sm leading-tight font-semibold tracking-normal">
            {info.title}
          </span>
          <span className="block text-xs text-muted-foreground">{periodLabel}</span>
        </span>
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 rounded-2xl bg-lavender px-3 text-center text-accent-foreground [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <span className="text-sm font-semibold">{info.title}</span>
          <span className="text-[0.8125rem] leading-snug">{info.description}</span>
          <span className="text-xs opacity-80">
            {periodLabel}
            {count > 1 ? ` · earned ${count} times` : ""}
          </span>
        </span>
      </span>
    </button>
  );
}
