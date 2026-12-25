"use client";

import { Pinky } from "@/components/illustrations/pinky";
import { PageMessage } from "./page-message";
import { RetryButton } from "./retry-button";

/** Takes the place of a page that could not load. Never her doing, and nothing is lost. */
export function Trouble({ children }: { children?: React.ReactNode }) {
  return (
    <PageMessage
      art={<Pinky variant="sleep" sizes="144px" className="h-48 aspect-[2/3] rounded-[2rem]" />}
      title="A small hiccup"
      action={<RetryButton />}
    >
      {children ?? "This page couldn't open just now. Everything you saved is safe."}
    </PageMessage>
  );
}
