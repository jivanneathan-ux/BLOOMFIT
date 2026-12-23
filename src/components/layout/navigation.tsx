"use client";

import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";
import { MAIN_NAV, MORE_NAV, isActive, type NavItem } from "./nav-items";

function BottomLinks({ pathname }: { pathname: string | null }) {
  return (
    <ul className="mx-auto grid max-w-lg grid-cols-5">
      {MAIN_NAV.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-15 flex-col items-center justify-center gap-0.5 rounded-xl text-[0.6875rem] font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/35 focus-visible:ring-inset",
                active ? "text-rose-ink" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "grid h-7.5 w-14 place-items-center rounded-full transition-colors duration-300 ease-petal",
                  active && "bg-blush",
                )}
              >
                <Icon className="size-5.5" strokeWidth={active ? 2.1 : 1.7} aria-hidden />
              </span>
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function CurrentPath({ children }: { children: (pathname: string | null) => ReactNode }) {
  return children(usePathname());
}

/** Dynamic pages only know their address on request, so the links render without it first. */
const WithPath = ({ children }: { children: (pathname: string | null) => ReactNode }) => (
  <Suspense fallback={children(null)}>
    <CurrentPath>{children}</CurrentPath>
  </Suspense>
);

export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/88 px-2 pt-1 pb-[max(0.25rem,calc(env(safe-area-inset-bottom)-0.5rem))] backdrop-blur-xl lg:hidden"
    >
      <WithPath>{(pathname) => <BottomLinks pathname={pathname} />}</WithPath>
    </nav>
  );
}

function SideLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-11 items-center gap-3 rounded-full px-4 text-[0.9375rem] font-semibold transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/35",
        active ? "bg-blush text-secondary-foreground" : "text-muted-foreground hover:bg-foreground/5",
      )}
    >
      <Icon className="size-5" strokeWidth={active ? 2.1 : 1.8} aria-hidden />
      {item.label}
    </Link>
  );
}

export function Sidebar({ footer }: { footer: ReactNode }) {
  const group = (items: NavItem[], pathname: string | null) => (
    <ul className="grid gap-1">
      {items.map((item) => (
        <li key={item.href}>
          <SideLink item={item} active={isActive(pathname, item.href)} />
        </li>
      ))}
    </ul>
  );
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-border bg-card/60 px-4 py-7 lg:flex">
      <Link
        href="/home"
        className="mb-8 rounded-xl px-3 outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
      >
        <Logo />
      </Link>
      <nav aria-label="Main">
        <WithPath>
          {(pathname) => (
            <>
              {group(MAIN_NAV, pathname)}
              <hr className="mx-4 my-4 border-border" />
              {group(MORE_NAV, pathname)}
            </>
          )}
        </WithPath>
      </nav>
      <div className="mt-auto pt-6">{footer}</div>
    </aside>
  );
}
