import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { PhotoGallery } from "@/components/progress/photo-gallery";
import { ProgressNav } from "@/components/progress/progress-nav";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";
import { getPhotos } from "@/lib/data/progress";

export const metadata: Metadata = { title: "Progress photos" };

export default function PhotosPage() {
  return (
    <>
      <PageHeader title="Progress" description="Only you can see this." />
      <ProgressNav />
      <Suspense fallback={<PageSkeleton cards={2} />}>
        <Photos />
      </Suspense>
    </>
  );
}

async function Photos() {
  const viewer = await requirePrimary();
  return <PhotoGallery photos={await getPhotos(viewer)} today={viewer.today} />;
}
