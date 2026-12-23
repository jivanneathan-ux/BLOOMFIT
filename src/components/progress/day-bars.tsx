"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Segmented } from "@/components/ui/segmented";
import { formatDate, type IsoDate } from "@/lib/dates";
import { compactNumber, wholeNumber } from "@/lib/utils";

export interface DayValues {
  day: IsoDate;
  calories: number;
  protein: number;
  water: number;
}

type Metric = "calories" | "protein" | "water";

const METRICS: { value: Metric; label: string; target: string; unit: string; color: string; step: number }[] =
  [
    {
      value: "calories",
      label: "Calories",
      target: "calorie target",
      unit: "kcal",
      color: "var(--rose)",
      step: 500,
    },
    {
      value: "protein",
      label: "Protein",
      target: "protein target",
      unit: "g",
      color: "var(--peach-deep)",
      step: 30,
    },
    {
      value: "water",
      label: "Water",
      target: "water goal",
      unit: "ml",
      color: "var(--lavender-deep)",
      step: 500,
    },
  ];

/** One bar per day against her target. Above or below, the colour stays the same. */
export function DayBars({ days, targets }: { days: DayValues[]; targets: Record<Metric, number> }) {
  const [metric, setMetric] = useState<Metric>("calories");
  const { label, unit, color, step, target: targetName } = METRICS.find((entry) => entry.value === metric)!;
  const target = targets[metric];
  const weekly = days.length <= 7;
  // Whole steps, so the axis reads 500, 1,000, 1,500 instead of odd numbers.
  const steps = Math.ceil(Math.max(target, ...days.map((day) => day[metric])) / step);
  const every = Math.ceil(steps / 5) * step;
  const top = Math.ceil((steps * step) / every) * every;

  return (
    <>
      <Segmented label="What to show" value={metric} onChange={setMetric} options={METRICS} />
      <div
        className="mt-4 h-52"
        role="img"
        aria-label={`${label} per day: ${days
          .filter((day) => day[metric] > 0)
          .map((day) => `${formatDate(day.day, "short")} ${wholeNumber(day[metric])} ${unit}`)
          .join(", ")}`}
      >
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 208 }}>
          <BarChart
            data={days}
            margin={{ top: 14, right: 4, bottom: 0, left: -12 }}
            barCategoryGap={weekly ? "28%" : "18%"}
            accessibilityLayer={false}
          >
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="day"
              tickFormatter={(day: IsoDate) =>
                weekly ? formatDate(day, "weekdayShort").slice(0, 2) : formatDate(day, "dayNumber")
              }
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              interval={weekly ? 0 : "preserveStartEnd"}
              minTickGap={14}
              tickMargin={8}
            />
            <YAxis
              domain={[0, top]}
              tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              ticks={Array.from({ length: top / every + 1 }, (_, index) => index * every)}
              tickFormatter={(value: number) => compactNumber(value)}
              width={50}
            />
            <Tooltip
              cursor={{ fill: "var(--blush)", radius: 10 }}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as DayValues | undefined;
                if (!active || !row) return null;
                return (
                  <div className="rounded-lg border border-border bg-popover px-3 py-2 text-[0.8125rem] shadow-lift">
                    <p className="text-muted-foreground">{formatDate(row.day, "medium")}</p>
                    <p className="font-semibold">
                      {row[metric] > 0 ? `${wholeNumber(row[metric])} ${unit}` : "Nothing logged"}
                    </p>
                  </div>
                );
              }}
            />
            <ReferenceLine y={target} stroke="var(--foreground)" strokeOpacity={0.4} strokeDasharray="3 5" />
            <Bar dataKey={metric} radius={[8, 8, 8, 8]} isAnimationActive={false} maxBarSize={34}>
              {days.map((day) => (
                <Cell key={day.day} fill={color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-2 text-center text-[0.8125rem] text-muted-foreground">
        The dotted line is your {targetName}, {wholeNumber(target)} {unit}
      </p>
    </>
  );
}
