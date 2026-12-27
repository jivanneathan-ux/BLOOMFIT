import Link from "next/link";
import { Flower3D } from "@/components/garden/flower-3d";
import { HeaderActions } from "@/components/layout/page-header";
import { Avatar } from "@/components/shared/avatar";
import type { Viewer } from "@/lib/auth/viewer";
import { formatDate, greetingFor } from "@/lib/dates";
import { flowerForMonthKey } from "@/lib/flower";
import { dailyMessage } from "@/lib/encouragement";
import { stageInfo, stageProgress, type Growth } from "@/lib/rewards";

export function Hero({
  viewer,
  avatarUrl,
  growth,
  monthKey,
}: {
  viewer: Viewer;
  avatarUrl: string | null;
  growth: Growth;
  monthKey?: string;
}) {
  const stage = stageInfo(growth.stage);
  const flower = flowerForMonthKey(monthKey ?? viewer.today);
  return (
    <header className="relative lg:mt-8 lg:mb-6 lg:overflow-hidden lg:rounded-3xl lg:bg-linear-to-r lg:from-hero-from lg:via-hero-via lg:to-hero-to lg:px-10 lg:pt-2 lg:shadow-card">
      <div
        className="pointer-events-none absolute -inset-x-4 -top-1 -bottom-24 -z-10 bg-linear-to-b from-hero-from via-hero-via to-background sm:-inset-x-6 lg:hidden"
        aria-hidden
      />
      <div className="safe-top flex items-center justify-between gap-3 pb-1 lg:hidden">
        <Link
          href="/profile"
          aria-label="Your profile"
          className="rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
        >
          <Avatar name={viewer.profile.display_name} url={avatarUrl} pinky />
        </Link>
        <HeaderActions />
      </div>
      <div className="flex items-end gap-1">
        <div className="min-w-0 flex-1 pt-3 pb-7 lg:pb-9">
          <p className="text-sm font-semibold text-muted-foreground">{formatDate(viewer.today, "full")}</p>
          <h1 className="mt-1 text-[clamp(2.05rem,9.6vw,2.7rem)] leading-[1.02] lg:text-6xl">
            {greetingFor(Math.floor(viewer.minutes / 60))}, beautiful!&nbsp;🌷
          </h1>
          <p className="mt-3 max-w-xs text-[0.9375rem] leading-snug lg:max-w-md lg:text-base">
            {dailyMessage(viewer.today)}
          </p>
        </div>
        <Link
          href="/garden"
          aria-label={`Your garden: a ${flower.name.toLowerCase()} at the ${stage.name} stage, ${stageProgress(growth)}% of the way to the next stage`}
          className="-mr-4 -mb-1.5 -ml-12 shrink-0 rounded-3xl outline-none focus-visible:ring-4 focus-visible:ring-ring/35 focus-visible:ring-inset lg:mr-6 lg:-mb-1 lg:-ml-8"
        >
          <Flower3D
            stage={growth.stage}
            progress={stageProgress(growth)}
            flower={flower}
            interactive={false}
            className="h-40 w-36 translate-x-4 lg:h-52 lg:w-44 lg:translate-x-0"
          />
        </Link>
      </div>
    </header>
  );
}
