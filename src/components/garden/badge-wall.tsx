import { BadgeIcon } from "@/components/shared/badge-icon";
import { Card, CardHeader } from "@/components/ui/card";
import type { EarnedBadge } from "@/lib/data/rewards";
import { addDays, formatDate, formatRange } from "@/lib/dates";
import { BADGES, badgeInfo } from "@/lib/rewards";

const SHOWN = 6;

const periodLabel = ({ period, period_start }: Pick<EarnedBadge, "period" | "period_start">) =>
  period === "week"
    ? formatRange(period_start, addDays(period_start, 6))
    : formatDate(period_start, period === "month" ? "month" : "shortYear");

export function BadgeWall({ earned }: { earned: EarnedBadge[] }) {
  const groups = new Map<string, EarnedBadge[]>();
  for (const badge of earned) groups.set(badge.badge_key, [...(groups.get(badge.badge_key) ?? []), badge]);
  const waiting = Object.keys(BADGES).filter((key) => !groups.has(key));

  return (
    <>
      <Card>
        <CardHeader
          title="Your badges"
          description={
            earned.length > 0
              ? "Every one of them is yours to keep"
              : "Finish a workout, log your meals or care for a habit to earn your first"
          }
          className={earned.length > 0 ? undefined : "mb-0"}
        />
        {groups.size > 0 ? (
          <ul className="grid grid-cols-3 gap-x-2 gap-y-5 sm:grid-cols-4 lg:grid-cols-5">
            {[...groups].map(([key, badges]) => (
              <li key={key} className="text-center">
                <span className="relative inline-block">
                  <BadgeIcon badgeKey={key} className="mx-auto size-18" />
                  {badges.length > 1 ? (
                    <span className="absolute -right-1 -bottom-1 rounded-full bg-primary px-1.5 py-0.5 text-xs font-bold text-primary-foreground ring-2 ring-card">
                      ×{badges.length}
                    </span>
                  ) : null}
                </span>
                <h3 className="mt-2 font-sans text-sm leading-tight font-semibold tracking-normal">
                  {badgeInfo(key).title}
                </h3>
                <p className="text-xs text-muted-foreground">{periodLabel(badges[0])}</p>
              </li>
            ))}
          </ul>
        ) : null}
      </Card>
      {waiting.length > 0 ? (
        <Card>
          <CardHeader title="Still to discover" description="No rush. They wait for you." />
          <WaitingBadges keys={waiting.slice(0, SHOWN)} />
          {waiting.length > SHOWN ? (
            <details className="group mt-3">
              <summary className="cursor-pointer list-none rounded-full py-2 text-sm font-semibold text-rose-ink outline-none group-open:hidden focus-visible:ring-4 focus-visible:ring-ring/35">
                Show {waiting.length - SHOWN} more
              </summary>
              <WaitingBadges keys={waiting.slice(SHOWN)} />
            </details>
          ) : null}
        </Card>
      ) : null}
    </>
  );
}

function WaitingBadges({ keys }: { keys: string[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {keys.map((key) => (
        <li key={key} className="flex items-center gap-3">
          <BadgeIcon badgeKey={key} className="size-11 opacity-55 grayscale-40" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold">{badgeInfo(key).title}</span>
            <span className="block text-[0.8125rem] text-muted-foreground">{badgeInfo(key).description}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
