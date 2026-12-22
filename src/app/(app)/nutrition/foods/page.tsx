import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { FoodsManager } from "@/components/nutrition/foods-manager";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";
import { getFoods } from "@/lib/data/nutrition";

export const metadata: Metadata = { title: "My foods" };

export default function FoodsPage() {
  return (
    <>
      <PageHeader
        title="My foods"
        description="Everything here is yours to correct."
        back={{ href: "/nutrition", label: "Nutrition" }}
      />
      <Suspense fallback={<PageSkeleton cards={4} />}>
        <Foods />
      </Suspense>
    </>
  );
}

async function Foods() {
  const viewer = await requirePrimary();
  return <FoodsManager foods={await getFoods(viewer)} />;
}
