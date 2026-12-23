"use client";

import { useState } from "react";
import { TrendChart } from "@/components/shared/trend-chart";
import { GrowthFlower } from "@/components/illustrations/flower";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Segmented } from "@/components/ui/segmented";
import { addDays, type IsoDate } from "@/lib/dates";
import {
  METRICS,
  METRIC_INFO,
  seriesFor,
  signed,
  smoothTrend,
  trendChange,
  type Measurement,
  type Metric,
} from "@/lib/progress";
import { compactNumber, round } from "@/lib/utils";

const RANGES = [
  { value: "30", label: "Month" },
  { value: "90", label: "3 months" },
  { value: "365", label: "Year" },
  { value: "all", label: "All" },
] as const;
type Range = (typeof RANGES)[number]["value"];

const COLORS: Record<Metric, string> = {
  weight_kg: "var(--rose)",
  waist_cm: "var(--lavender-deep)",
  hips_cm: "var(--peach-deep)",
  thigh_cm: "var(--sage)",
};

export function TrendCard({
  measurements,
  goalWeight,
  note,
  today,
}: {
  measurements: Measurement[];
  goalWeight: number | null;
  note: string;
  today: IsoDate;
}) {
  const [metric, setMetric] = useState<Metric>("weight_kg");
  const [range, setRange] = useState<Range>("90");
  const { label, unit } = METRIC_INFO[metric];
  const all = smoothTrend(seriesFor(measurements, metric));
  const from = range === "all" ? "" : addDays(today, -Number(range));
  const points = all.filter((point) => point.date >= from);
  const latest = all.at(-1);
  const month = trendChange(seriesFor(measurements, metric), 28, today);
  // Weight wobbles from day to day, so it gets a trend line. Tape measurements do not need one.
  const shown = metric === "weight_kg" ? points : points.map(({ date, value }) => ({ date, value }));

  return (
    <Card>
      <Segmented
        label="What to show"
        value={metric}
        onChange={setMetric}
        options={METRICS.map((value) => ({ value, label: METRIC_INFO[value].label }))}
      />
      <div className="mt-5 flex items-end justify-between gap-3">
        <div>
          <h2 className="font-sans text-[0.8125rem] font-normal tracking-normal text-muted-foreground">
            {metric === "weight_kg" ? "Your trend" : label}
          </h2>
          <p>
            <span className="numeral text-[2.8rem] leading-none">
              {latest ? compactNumber(metric === "weight_kg" ? round(latest.trend, 1) : latest.value) : "–"}
            </span>
            <span className="text-muted-foreground"> {unit}</span>
          </p>
        </div>
        {month !== null ? (
          <p className="pb-1 text-right text-[0.8125rem] text-muted-foreground">
            <span className="block text-base font-semibold text-foreground">{signed(month, unit)}</span>
            in four weeks
          </p>
        ) : null}
      </div>
      {shown.length > 0 ? (
        <>
          <TrendChart
            points={shown}
            unit={unit}
            label={metric === "weight_kg" ? "Trend" : label}
            color={COLORS[metric]}
            goal={metric === "weight_kg" ? goalWeight : null}
            className="mt-3"
          />
          <Segmented label="Period" value={range} onChange={setRange} options={RANGES} className="mt-3" />
        </>
      ) : (
        <EmptyState
          art={<GrowthFlower stage="sprout" still className="h-28" />}
          title={latest ? "Nothing in this period" : "Your line starts here"}
          className="py-5"
        >
          {latest
            ? "Choose a longer period to see earlier check-ins."
            : `Add your ${label.toLowerCase()} in a check-in and it will appear here.`}
        </EmptyState>
      )}
      {latest && shown.length === 0 ? (
        <Segmented label="Period" value={range} onChange={setRange} options={RANGES} />
      ) : null}
      {metric === "weight_kg" ? <p className="mt-4 rounded-xl bg-blush px-4 py-3 text-sm">{note}</p> : null}
    </Card>
  );
}
