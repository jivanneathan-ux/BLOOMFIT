"use client";

import { useId } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDate, type IsoDate } from "@/lib/dates";
import { cn, compactNumber } from "@/lib/utils";

export interface TrendPoint {
  date: IsoDate;
  value: number;
  /** A smoothed value. When present, it is the line and the measurements are dots. */
  trend?: number;
}

interface Row extends TrendPoint {
  at: number;
}

const toTime = (date: IsoDate) => Date.parse(`${date}T00:00:00Z`);
const toDate = (time: number) => new Date(time).toISOString().slice(0, 10);

function ChartTooltip({
  active,
  payload,
  unit,
  label,
}: {
  active?: boolean;
  payload?: readonly { payload?: unknown }[];
  unit: string;
  label: string;
}) {
  const row = payload?.[0]?.payload as Row | undefined;
  if (!active || !row) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 text-[0.8125rem] shadow-lift">
      <p className="text-muted-foreground">{formatDate(row.date, "medium")}</p>
      <p className="font-semibold">
        {compactNumber(row.value)} {unit}
      </p>
      {row.trend !== undefined ? (
        <p className="text-muted-foreground">
          {label} {compactNumber(row.trend)} {unit}
        </p>
      ) : null}
    </div>
  );
}

/** A calm line over time. Never coloured as good or bad, because the direction is hers to judge. */
export function TrendChart({
  points,
  unit,
  label,
  color = "var(--rose)",
  goal,
  className,
}: {
  points: TrendPoint[];
  unit: string;
  /** What the smooth line is called in the tooltip, for example "Trend". */
  label: string;
  color?: string;
  goal?: number | null;
  className?: string;
}) {
  const id = useId();
  const data: Row[] = points.map((point) => ({ ...point, at: toTime(point.date) }));
  const smooth = points.some((point) => point.trend !== undefined);
  const values = points.flatMap((point) => [point.value, point.trend ?? point.value]);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const margin = Math.max((high - low) * 0.25, high * 0.01, 0.5);
  const domain: [number, number] = [
    Math.max(0, Math.floor((low - margin) * 2) / 2),
    Math.ceil((high + margin) * 2) / 2,
  ];
  // The goal only appears once it is close enough not to squash everything else.
  const showGoal = typeof goal === "number" && goal >= domain[0] && goal <= domain[1];
  const single = data.length === 1;

  return (
    <div
      className={cn("h-56 w-full", className)}
      role="img"
      aria-label={`${label} chart, from ${compactNumber(points[0]?.value ?? 0)} ${unit} to ${compactNumber(points.at(-1)?.value ?? 0)} ${unit} over ${points.length} entries`}
    >
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 224 }}>
        <ComposedChart
          data={data}
          margin={{ top: 10, right: 10, bottom: 0, left: -14 }}
          accessibilityLayer={false}
        >
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={color} stopOpacity={0.32} />
              <stop offset="1" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="at"
            type="number"
            scale="time"
            domain={single ? [data[0].at - 864e5 * 3, data[0].at + 864e5 * 3] : ["dataMin", "dataMax"]}
            tickFormatter={(time: number) => formatDate(toDate(time), "short")}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            minTickGap={44}
            tickMargin={8}
          />
          <YAxis
            domain={domain}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value: number) => compactNumber(value)}
            tickCount={4}
            width={50}
          />
          <Tooltip
            content={<ChartTooltip unit={unit} label={label} />}
            cursor={{ stroke: "var(--ring)", strokeDasharray: "3 4" }}
          />
          {showGoal ? (
            <ReferenceLine
              y={goal}
              stroke="var(--lavender-deep)"
              strokeDasharray="4 5"
              label={{
                value: "One day",
                position: "insideTopLeft",
                fill: "var(--lavender-ink)",
                fontSize: 11,
              }}
            />
          ) : null}
          <Area
            type="monotone"
            dataKey={smooth ? "trend" : "value"}
            stroke={color}
            strokeWidth={3}
            fill={`url(#${id})`}
            dot={smooth ? false : { r: 4, fill: "var(--card)", stroke: color, strokeWidth: 2.5 }}
            activeDot={{ r: 5, fill: color, stroke: "var(--card)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
          {smooth ? (
            <Line
              type="monotone"
              dataKey="value"
              stroke="transparent"
              dot={{ r: 3.5, fill: "var(--card)", stroke: color, strokeWidth: 1.8, strokeOpacity: 0.75 }}
              activeDot={false}
              isAnimationActive={false}
              legendType="none"
            />
          ) : null}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
