import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Flower2, Pencil, Settings, Shirt } from "lucide-react";
import { BloomMark } from "@/components/illustrations/flower";
import { PageHeader } from "@/components/layout/page-header";
import { AvatarPicker } from "@/components/profile/avatar-picker";
import { DressUpStudio } from "@/components/profile/dress-up-studio";
import { SignOutButton } from "@/components/profile/sign-out-button";
import { TargetsCard } from "@/components/profile/targets-form";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";
import { targetsOf } from "@/lib/data/nutrition";
import { getAvatarUrl } from "@/lib/data/progress";
import { pandaLookOf } from "@/lib/panda-look";
import { compactNumber, plural } from "@/lib/utils";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" />
      <Suspense fallback={<PageSkeleton cards={3} />}>
        <Profile />
      </Suspense>
    </>
  );
}

async function Profile() {
  const viewer = await requirePrimary();
  const { profile } = viewer;
  const avatarUrl = await getAvatarUrl(viewer);
  const facts = [
    { label: "Age", value: profile.age === null ? null : String(profile.age) },
    { label: "Height", value: profile.height_cm === null ? null : `${compactNumber(profile.height_cm)} cm` },
    { label: "Work", value: profile.workplace },
    { label: "Gym", value: profile.gym },
    {
      label: "Training",
      value: `Up to ${plural(profile.training_days_target, "day")} a week, less when you're tired`,
    },
    { label: "Your days", value: profile.lifestyle_note },
  ].filter((fact) => fact.value);

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-5">
      <div className="grid gap-4 lg:gap-5">
        <section className="rounded-3xl bg-linear-to-b from-hero-from via-hero-via to-hero-to px-6 py-8 text-center shadow-card">
          <AvatarPicker name={profile.display_name} url={avatarUrl} />
          <h2 className="mt-4 text-[2.1rem] leading-tight break-words">{profile.display_name}</h2>
          {profile.primary_goal ? <p className="mt-1">{profile.primary_goal}</p> : null}
        </section>
        <Card>
          <CardHeader
            title="About you"
            action={
              <Button asChild variant="ghost" size="icon">
                <Link href="/profile/edit" aria-label="Edit your profile">
                  <Pencil className="size-4.5" aria-hidden />
                </Link>
              </Button>
            }
          />
          <dl className="grid gap-3">
            {facts.map(({ label, value }) => (
              <div key={label} className="flex gap-4">
                <dt className="w-20 shrink-0 text-muted-foreground">{label}</dt>
                <dd className="min-w-0 flex-1 break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
      <div className="grid gap-4 lg:gap-5">
        <DressUpStudio initialLook={pandaLookOf(profile)} />
        <TargetsCard targets={targetsOf(viewer)} />
        {profile.objectives.length > 0 ? (
          <Card>
            <CardHeader title="What matters to you" />
            <ul className="grid gap-2.5">
              {profile.objectives.map((objective, index) => (
                <li key={index} className="flex gap-3">
                  <BloomMark className="mt-0.5 size-5 shrink-0" />
                  <span className="min-w-0 break-words">{objective}</span>
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
        <Card className="p-2 sm:p-2">
          <ul>
            {[
              {
                href: "#dress-pinky",
                label: "Dress up Pinky",
                note: "Hats, glasses and outfits for your panda",
                icon: Shirt,
              },
              {
                href: "/garden",
                label: "Your garden",
                note: "This month's flower and your badges",
                icon: Flower2,
              },
              {
                href: "/settings",
                label: "Settings",
                note: "Reminders, budgets, night mode and privacy",
                icon: Settings,
              },
            ].map(({ href, label, note, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex items-center gap-4 rounded-2xl p-3 outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blush text-rose-ink">
                    <Icon className="size-5" strokeWidth={1.8} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{label}</span>
                    <span className="block text-[0.8125rem] text-muted-foreground">{note}</span>
                  </span>
                  <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <SignOutButton className="w-full" />
      </div>
    </div>
  );
}
