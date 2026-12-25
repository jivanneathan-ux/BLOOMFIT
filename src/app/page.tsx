import Image from "next/image";
import Link from "next/link";
import { Pinky } from "@/components/illustrations/pinky";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";

/** The front door. Signed-in visitors are sent straight to their dashboard by the proxy. */
export default function LandingPage() {
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-linear-to-b from-hero-from via-hero-via to-background lg:flex-row-reverse lg:items-center">
      <div className="relative mx-auto h-[52dvh] w-full max-w-lg lg:h-dvh lg:max-w-none lg:flex-1">
        <Image
          src="/art/bouquet.webp"
          alt="A watercolour bouquet of tulips, peonies and lavender"
          fill
          preload
          sizes="(min-width: 1024px) 55vw, 100vw"
          className="object-contain object-bottom p-6 pt-[max(1.5rem,env(safe-area-inset-top))] lg:p-16"
        />
        <Pinky
          variant="main"
          eager
          sizes="(min-width: 1024px) 320px, 160px"
          className="absolute right-4 bottom-4 h-40 aspect-[2/3] -rotate-2 rounded-[2rem] shadow-lift lg:right-12 lg:bottom-12 lg:h-80"
        />
      </div>
      <div className="flex flex-1 flex-col px-7 pt-4 pb-[max(2rem,env(safe-area-inset-bottom))] text-center lg:max-w-xl lg:justify-center lg:px-20 lg:text-left">
        <Logo className="justify-center text-xl lg:justify-start" />
        <h1 className="mt-5 text-[2.9rem] leading-[1.02] lg:text-7xl">Bloom into your strongest self.</h1>
        <p className="mx-auto mt-4 max-w-sm text-muted-foreground lg:mx-0 lg:text-lg">
          A quiet, pretty place for your meals, workouts and self-care. Made for one very special person.
        </p>
        <div className="mt-auto grid gap-3 pt-8 lg:mt-0 lg:max-w-xs">
          <Button asChild size="lg">
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/register">I have an invitation</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
