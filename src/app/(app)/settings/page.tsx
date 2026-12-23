import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { AccountCard } from "@/components/settings/account-card";
import { BudgetCard } from "@/components/settings/budget-form";
import { PushPanel } from "@/components/settings/push-panel";
import { ReminderList } from "@/components/settings/reminder-list";
import { SharingCard } from "@/components/settings/sharing-card";
import { ThemeCard } from "@/components/settings/theme-card";
import { Card, CardHeader } from "@/components/ui/card";
import { PageSkeleton } from "@/components/ui/skeleton";
import { requirePrimary } from "@/lib/auth/viewer";
import { getConnection } from "@/lib/data/notes";
import { getDevices, getReminders } from "@/lib/data/settings";
import { VAPID_PUBLIC_KEY } from "@/lib/env";
import { isPushConfigured } from "@/lib/push";
import { themeSchema } from "@/lib/validation/schemas";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <Suspense fallback={<PageSkeleton cards={4} />}>
        <Settings />
      </Suspense>
    </>
  );
}

async function Settings() {
  const viewer = await requirePrimary();
  const { profile } = viewer;
  const [reminders, devices, connection] = await Promise.all([
    getReminders(viewer),
    getDevices(viewer),
    getConnection(viewer),
  ]);
  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:gap-5">
      <div className="grid gap-4 lg:gap-5">
        <ThemeCard theme={themeSchema.catch("light").parse(profile.theme)} />
        <Card>
          <CardHeader title="Reminders" description="All optional, never pushy" />
          <PushPanel publicKey={VAPID_PUBLIC_KEY} configured={isPushConfigured()} devices={devices} />
          <ReminderList reminders={reminders} />
        </Card>
      </div>
      <div className="grid gap-4 lg:gap-5">
        <SharingCard connection={connection} />
        <BudgetCard
          key={profile.updated_at}
          budgets={{
            breakfast_budget: profile.breakfast_budget,
            lunch_budget: profile.lunch_budget,
            dinner_budget: profile.dinner_budget,
            daily_budget: profile.daily_budget,
            weekly_budget: profile.weekly_budget,
          }}
        />
        <AccountCard
          email={viewer.email}
          deletes="Your diary, workouts, measurements, photos and notes are removed for good. This can't be undone."
        />
        <p className="px-2 text-center text-[0.8125rem] text-muted-foreground">
          BLOOMFIT offers general wellbeing ideas, not medical advice. Nutrition values are estimates you can
          correct.
        </p>
      </div>
    </div>
  );
}
