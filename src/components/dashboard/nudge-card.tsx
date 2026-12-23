"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { REMINDER_INFO, type ReminderKind } from "@/lib/reminders";

/** A reminder she switched on, shown inside the app. It needs no notification permission. */
export function NudgeCard({ kind }: { kind: ReminderKind }) {
  const [hidden, setHidden] = useState(false);
  const { title, body, url } = REMINDER_INFO[kind];
  if (hidden) return null;
  return (
    <div className="flex items-center gap-1 rounded-2xl border border-border/70 bg-card py-2 pr-2 pl-4 shadow-card">
      <Link
        href={url}
        className="flex min-h-12 min-w-0 flex-1 items-center gap-3 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{title}</span>
          <span className="block text-[0.8125rem] text-muted-foreground">{body}</span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
      <Button variant="ghost" size="icon" aria-label="Hide this reminder" onClick={() => setHidden(true)}>
        <X className="size-4.5 text-muted-foreground" aria-hidden />
      </Button>
    </div>
  );
}
