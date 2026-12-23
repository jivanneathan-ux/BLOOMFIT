import { Card } from "@/components/ui/card";
import { BloomMark } from "@/components/illustrations/flower";
import { journeyPercent, seriesFor, smoothTrend, type Measurement } from "@/lib/progress";
import { compactNumber } from "@/lib/utils";

/** Her long-term direction. A place to grow towards, never a deadline. */
export function DirectionCard({
  start,
  goal,
  measurements,
}: {
  start: number | null;
  goal: number | null;
  measurements: Measurement[];
}) {
  if (start === null || goal === null) return null;
  const current = smoothTrend(seriesFor(measurements, "weight_kg")).at(-1)?.trend ?? start;
  const share = journeyPercent(start, goal, current) ?? 0;
  return (
    <Card className="bg-linear-to-br from-card to-lavender">
      <h2 className="text-[1.45rem] leading-tight">One day, if it feels right</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        A longer-term direction with no date on it. Feeling strong, rested and well fed always comes first.
      </p>
      <div className="mt-5 flex items-end gap-3">
        <span className="text-center">
          <span className="numeral block text-2xl leading-none">{compactNumber(start)}</span>
          <span className="text-xs text-muted-foreground">start, kg</span>
        </span>
        <div
          className="relative mb-4 h-2.5 flex-1 rounded-full bg-card"
          role="img"
          aria-label={`From ${compactNumber(start)} to ${compactNumber(goal)} kilograms`}
        >
          <span
            className="absolute inset-y-0 left-0 rounded-full bg-lavender-deep/70"
            style={{ width: `${Math.max(share, 4)}%` }}
          />
          <span
            className="absolute top-1/2 -translate-1/2"
            style={{ left: `${Math.min(96, Math.max(4, share))}%` }}
          >
            <BloomMark className="size-9" />
          </span>
        </div>
        <span className="text-center">
          <span className="numeral block text-2xl leading-none">{compactNumber(goal)}</span>
          <span className="text-xs text-muted-foreground">one day, kg</span>
        </span>
      </div>
    </Card>
  );
}
