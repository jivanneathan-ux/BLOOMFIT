"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const PAGES = [
  { href: "/progress", label: "Check-ins" },
  { href: "/progress/photos", label: "Photos" },
  { href: "/progress/reports", label: "Summaries" },
];

/** Switches between the three parts of Progress. */
export function ProgressNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Progress" className="mb-5 flex max-w-md gap-1 rounded-full bg-foreground/6 p-1">
      {PAGES.map(({ href, label }) => {
        const current = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "flex h-10 flex-1 items-center justify-center rounded-full px-2 text-[0.8125rem] font-semibold transition-colors duration-200 outline-none focus-visible:ring-4 focus-visible:ring-ring/35",
              current ? "bg-thumb text-foreground shadow-card" : "text-muted-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
