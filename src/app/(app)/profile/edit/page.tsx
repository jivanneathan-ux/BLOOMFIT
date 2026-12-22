import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { ProfileForm } from "@/components/profile/profile-form";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";

export const metadata: Metadata = { title: "Edit profile" };

export default function EditProfilePage() {
  return (
    <>
      <PageHeader title="Edit profile" back={{ href: "/profile", label: "Profile" }} />
      <Suspense fallback={<PageSkeleton cards={3} />}>
        <Form />
      </Suspense>
    </>
  );
}

const text = (value: string | number | null) => (value === null ? "" : String(value));

async function Form() {
  const { profile } = await requirePrimary();
  return (
    <ProfileForm
      key={profile.updated_at}
      initial={{
        display_name: profile.display_name,
        age: text(profile.age),
        height_cm: text(profile.height_cm),
        start_weight_kg: text(profile.start_weight_kg),
        goal_weight_kg: text(profile.goal_weight_kg),
        workplace: text(profile.workplace),
        gym: text(profile.gym),
        lifestyle_note: text(profile.lifestyle_note),
        primary_goal: text(profile.primary_goal),
        objectives: profile.objectives,
        training_days_target: profile.training_days_target,
      }}
    />
  );
}
