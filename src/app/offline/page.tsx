import type { Metadata } from "next";
import { Pinky } from "@/components/illustrations/pinky";
import { FULL_PAGE, PageMessage } from "@/components/shared/page-message";
import { RetryButton } from "@/components/shared/retry-button";

export const metadata: Metadata = { title: "Offline" };

/** Kept on the phone by the service worker, and shown under the address she asked for. */
export default function OfflinePage() {
  return (
    <main className={FULL_PAGE}>
      <PageMessage
        art={<Pinky variant="sleep" sizes="160px" className="h-52 aspect-[2/3] rounded-[2rem]" />}
        title="No signal right now"
        action={<RetryButton />}
      >
        Your garden is safe online. Sets you ticked in a workout are kept on this phone and saved when
        you&apos;re back.
      </PageMessage>
    </main>
  );
}
