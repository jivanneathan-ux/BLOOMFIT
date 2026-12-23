"use client";

import { GrowthFlower } from "@/components/illustrations/flower";
import { PageMessage } from "./page-message";
import { RetryButton } from "./retry-button";

/** Takes the place of a page that could not load. Never her doing, and nothing is lost. */
export function Trouble({ children }: { children?: React.ReactNode }) {
  return (
    <PageMessage
      art={<GrowthFlower stage="bud" className="mx-auto h-48" />}
      title="A small hiccup"
      action={<RetryButton />}
    >
      {children ?? "This page couldn't open just now. Everything you saved is safe."}
    </PageMessage>
  );
}
