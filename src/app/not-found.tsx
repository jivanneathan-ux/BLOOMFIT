import type { Metadata } from "next";
import { NothingHere } from "@/components/shared/nothing-here";
import { FULL_PAGE } from "@/components/shared/page-message";

export const metadata: Metadata = { title: "Not found" };

export default function NotFound() {
  return (
    <main className={FULL_PAGE}>
      <NothingHere />
    </main>
  );
}
