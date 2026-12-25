"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";
import type { CelebrationMoment } from "@/lib/moments";

const DISMISSED_KEY = "bloomfit-moment-dismissed";

function readDismissed(): string[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(DISMISSED_KEY) ?? "[]") as unknown;
    return Array.isArray(saved) ? saved.filter((entry): entry is string => typeof entry === "string") : [];
  } catch {
    return [];
  }
}

/** Kind words waiting to be written, from what she chose to share this week. */
export function MomentPrompts({ moments }: { moments: CelebrationMoment[] }) {
  const mounted = useMounted();
  const [dismissedHere, setDismissedHere] = useState<string[] | null>(null);
  const dismissed = dismissedHere ?? (mounted ? readDismissed() : []);

  const visible = moments.filter((moment) => !dismissed.includes(moment.id));
  if (visible.length === 0) return null;

  const dismiss = (id: string) => {
    const next = [...dismissed, id];
    setDismissedHere(next);
    try {
      window.localStorage.setItem(DISMISSED_KEY, JSON.stringify(next));
    } catch {
      /* private mode: forgetting is fine */
    }
  };

  return (
    <div className="mb-5 grid gap-3">
      {visible.map((moment) => (
        <section
          key={moment.id}
          aria-label={moment.title}
          className="rounded-2xl border border-border/70 bg-lavender p-4 text-accent-foreground shadow-card"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="font-semibold">{moment.title}</h3>
              <p className="text-sm opacity-80">{moment.detail}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="-mt-1 -mr-1 shrink-0"
              aria-label={`Not now (${moment.title})`}
              onClick={() => dismiss(moment.id)}
            >
              <X aria-hidden />
            </Button>
          </div>
          <p className="mt-2 rounded-xl bg-card/70 px-3 py-2 text-sm italic">“{moment.draft}”</p>
          <Button asChild variant="soft" size="sm" className="mt-3">
            <Link href={`/supporter?note=${encodeURIComponent(moment.draft)}#write-note`}>
              <Heart aria-hidden /> Send her a word about it
            </Link>
          </Button>
        </section>
      ))}
    </div>
  );
}
