import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getViewerQuietly } from "@/lib/auth/viewer";
import { getUnreadNotes } from "@/lib/data/notes";
import { MoreMenu } from "./more-menu";

async function UnreadDot() {
  const viewer = await getViewerQuietly();
  const unread = viewer ? await getUnreadNotes(viewer).catch(() => []) : [];
  if (unread.length === 0) return null;
  return (
    <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] leading-none font-bold text-primary-foreground ring-2 ring-background">
      {unread.length}
      <span className="sr-only"> unread</span>
    </span>
  );
}

export function HeaderActions() {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <Button asChild variant="ghost" size="icon" className="bg-card/70 shadow-card">
        <Link href="/notes" aria-label="Little notes">
          <Mail className="size-5" strokeWidth={1.8} aria-hidden />
          <Suspense fallback={null}>
            <UnreadDot />
          </Suspense>
        </Link>
      </Button>
      <MoreMenu />
    </div>
  );
}

/** Title row shared by every page. Sub-pages get a way back instead of the menu. */
export function PageHeader({
  title,
  description,
  back,
  action,
}: {
  title: ReactNode;
  description?: ReactNode;
  back?: { href: string; label: string };
  action?: ReactNode;
}) {
  return (
    <header className="safe-top mb-5 lg:mb-7 lg:pt-10">
      {back ? (
        <Link
          href={back.href}
          className="-ml-2 mb-1 inline-flex h-10 items-center gap-1 rounded-full pr-3 pl-1 text-sm font-semibold text-muted-foreground outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
        >
          <ChevronLeft className="size-5" aria-hidden />
          {back.label}
        </Link>
      ) : null}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[2.35rem] leading-[1.05] lg:text-5xl">{title}</h1>
          {description ? <p className="mt-1.5 text-muted-foreground">{description}</p> : null}
        </div>
        {action ?? (back ? null : <HeaderActions />)}
      </div>
    </header>
  );
}
