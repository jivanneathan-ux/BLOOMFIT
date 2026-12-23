import { Suspense } from "react";
import { AccountTheme } from "@/components/layout/account";
import { Logo } from "@/components/layout/logo";
import { ServiceWorker } from "@/components/layout/service-worker";

export default function SupporterLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="safe-top mx-auto flex max-w-4xl items-center px-4 pb-2 sm:px-6">
        <Logo />
      </header>
      <main id="content" className="mx-auto w-full max-w-4xl min-w-0 overflow-x-clip px-4 pb-16 sm:px-6">
        {children}
      </main>
      <Suspense fallback={null}>
        <AccountTheme />
      </Suspense>
      <ServiceWorker />
    </>
  );
}
