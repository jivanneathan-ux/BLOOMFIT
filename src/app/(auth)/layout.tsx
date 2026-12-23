import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative isolate grid min-h-dvh overflow-hidden bg-linear-to-b from-hero-from via-hero-via to-background lg:grid-cols-[1fr_1.1fr]">
      <div className="absolute inset-x-0 top-0 -z-10 h-72 lg:static lg:z-0 lg:h-auto">
        <div className="relative h-full lg:sticky lg:top-0 lg:h-dvh">
          <Image
            src="/art/bouquet.webp"
            alt=""
            fill
            preload
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="mask-b-from-40% object-cover object-[50%_18%] opacity-50 lg:mask-none lg:object-contain lg:p-14 lg:opacity-100 dark:opacity-30 lg:dark:opacity-100"
          />
        </div>
      </div>
      <div className="flex flex-col items-center px-5 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] lg:justify-center lg:px-12">
        <Link
          href="/"
          className="rounded-xl p-2 outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
        >
          <Logo />
        </Link>
        <div className="mt-24 w-full max-w-md rounded-3xl bg-card p-6 shadow-lift sm:p-9 lg:mt-8">
          {children}
        </div>
      </div>
    </main>
  );
}
