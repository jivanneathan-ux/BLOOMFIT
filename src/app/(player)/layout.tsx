import { Suspense } from "react";
import { AccountTheme } from "@/components/layout/account";
import { ServiceWorker } from "@/components/layout/service-worker";

/** The workout session, without navigation around it. */
export default function PlayerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <main
        id="content"
        className="mx-auto w-full max-w-2xl min-w-0 px-4 pb-[calc(3rem+env(safe-area-inset-bottom))] sm:px-6"
      >
        {children}
      </main>
      <Suspense fallback={null}>
        <AccountTheme />
      </Suspense>
      <ServiceWorker />
    </>
  );
}
