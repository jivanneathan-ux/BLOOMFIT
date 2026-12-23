import { Suspense } from "react";
import { AccountTheme, SidebarAccount } from "@/components/layout/account";
import { BottomNav, Sidebar } from "@/components/layout/navigation";
import { ServiceWorker } from "@/components/layout/service-worker";
import { Skeleton } from "@/components/ui/skeleton";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a
        href="#content"
        className="sr-only z-60 rounded-full bg-primary px-5 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </a>
      <Sidebar
        footer={
          <Suspense fallback={<Skeleton className="mx-3 h-10" />}>
            <SidebarAccount />
          </Suspense>
        }
      />
      <main
        id="content"
        className="mx-auto w-full max-w-5xl min-w-0 overflow-x-clip px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-10 lg:pb-16"
      >
        {children}
      </main>
      <BottomNav />
      <Suspense fallback={null}>
        <AccountTheme />
      </Suspense>
      <ServiceWorker />
    </div>
  );
}
