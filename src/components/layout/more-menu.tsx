"use client";

import { useState } from "react";
import Link from "next/link";
import { LayoutGrid } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { MORE_NAV } from "./nav-items";

const TONES = ["bg-blush text-rose-ink", "bg-lavender text-lavender-ink", "bg-peach text-peach-ink"];

/** The secondary menu on phones. Desktop shows the same links in the sidebar. */
export function MoreMenu() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        size="icon"
        aria-label="More"
        className="bg-card/70 shadow-card lg:hidden"
        onClick={() => setOpen(true)}
      >
        <LayoutGrid className="size-5" strokeWidth={1.8} aria-hidden />
      </Button>
      <Sheet open={open} onOpenChange={setOpen} title="More for you">
        <ul className="grid grid-cols-2 gap-3 pb-2">
          {MORE_NAV.map(({ href, label, icon: Icon, note }, index) => (
            <li key={href}>
              <Link
                href={href}
                onClick={() => setOpen(false)}
                className="flex h-full flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition-transform duration-200 ease-petal outline-none focus-visible:ring-4 focus-visible:ring-ring/35 active:scale-[0.98]"
              >
                <span
                  className={cn("grid size-11 place-items-center rounded-full", TONES[index % TONES.length])}
                >
                  <Icon className="size-5" strokeWidth={1.8} aria-hidden />
                </span>
                <span>
                  <span className="block font-semibold">{label}</span>
                  <span className="block text-[0.8125rem] leading-snug text-muted-foreground">{note}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
