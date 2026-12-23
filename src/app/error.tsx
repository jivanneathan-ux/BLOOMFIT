"use client";

import { FULL_PAGE } from "@/components/shared/page-message";
import { Trouble } from "@/components/shared/trouble";

export default function RootError() {
  return (
    <main className={FULL_PAGE}>
      <Trouble />
    </main>
  );
}
