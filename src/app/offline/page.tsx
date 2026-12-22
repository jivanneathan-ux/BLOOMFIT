import type { Metadata } from "next";
import { GrowthFlower } from "@/components/illustrations/flower";
import { RetryButton } from "./retry-button";

export const metadata: Metadata = { title: "Offline" };

/** Kept on the phone by the service worker and shown when there is no connection. */
export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-linear-to-b from-hero-from via-hero-via to-background px-7 text-center">
      <div className="max-w-sm">
        <GrowthFlower stage="bud" className="mx-auto h-52" />
        <h1 className="mt-6 text-4xl leading-tight">No signal right now</h1>
        <p className="mt-2 mb-7 text-muted-foreground">
          Your garden is safe online. Sets you ticked in a workout are kept on this phone and saved when you&apos;re back.
        </p>
        <RetryButton />
      </div>
    </main>
  );
}
