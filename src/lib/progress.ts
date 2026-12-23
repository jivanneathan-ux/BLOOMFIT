import { addDays, diffDays, type IsoDate } from "./dates";
import { round } from "./utils";

export const METRICS = ["weight_kg", "waist_cm", "hips_cm", "thigh_cm"] as const;
export type Metric = (typeof METRICS)[number];

export const METRIC_INFO: Record<Metric, { label: string; unit: string }> = {
  weight_kg: { label: "Weight", unit: "kg" },
  waist_cm: { label: "Waist", unit: "cm" },
  hips_cm: { label: "Hips", unit: "cm" },
  thigh_cm: { label: "Thighs", unit: "cm" },
};

export const CONTEXT_OPTIONS = [
  { value: "cycle", label: "Period or cycle" },
  { value: "salty_meal", label: "Salty meal" },
  { value: "poor_sleep", label: "Short sleep" },
  { value: "stress", label: "Busy week" },
  { value: "travel", label: "Travel" },
  { value: "sore", label: "Sore muscles" },
] as const;

export type MeasurementContext = (typeof CONTEXT_OPTIONS)[number]["value"];

export interface Measurement {
  id: string;
  measured_on: IsoDate;
  weight_kg: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  thigh_cm: number | null;
  context: string[];
  note: string | null;
}

export interface Point {
  date: IsoDate;
  value: number;
}

/** Oldest first, only the days that have a value. */
export const seriesFor = (measurements: Measurement[], metric: Metric): Point[] =>
  measurements
    .filter((entry) => entry[metric] !== null)
    .map((entry) => ({ date: entry.measured_on, value: entry[metric] as number }))
    .sort((a, b) => a.date.localeCompare(b.date));

/**
 * A line that follows the direction instead of the daily wobble. Each reading pulls
 * the trend a little, and pulls harder after a long gap.
 */
export function smoothTrend(points: Point[]): (Point & { trend: number })[] {
  let trend: number | null = null;
  let previous: IsoDate | null = null;
  return points.map((point) => {
    if (trend === null || previous === null) trend = point.value;
    else {
      const gap = Math.max(1, diffDays(previous, point.date));
      const pull = 1 - 0.85 ** gap;
      trend = trend + pull * (point.value - trend);
    }
    previous = point.date;
    return { ...point, trend: round(trend, 2) };
  });
}

/** Change in the trend over a window, or null when there is not enough to say. */
export function trendChange(points: Point[], days: number, today: IsoDate): number | null {
  const smoothed = smoothTrend(points);
  const from = addDays(today, -days);
  const inWindow = smoothed.filter((point) => point.date >= from);
  if (inWindow.length < 2) return null;
  const before = smoothed.filter((point) => point.date < from).at(-1) ?? inWindow[0];
  return round(inWindow[inWindow.length - 1].trend - before.trend, 1);
}

export function latestChange(points: Point[]) {
  const last = points.at(-1);
  const previous = points.at(-2);
  if (!last) return null;
  return { latest: last, change: previous ? round(last.value - previous.value, 1) : null };
}

export const signed = (value: number, unit: string) =>
  value === 0 ? `no change` : `${value > 0 ? "+" : "−"}${Math.abs(value)} ${unit}`;

/**
 * Explains the newest weight kindly. A single higher reading is never described as
 * fat gain, because water, salt, sleep, sore muscles and hormones move it every day.
 */
export function weightNote(measurements: Measurement[], today: IsoDate): string {
  const points = seriesFor(measurements, "weight_kg");
  const latest = latestChange(points);
  if (!latest) return "Whenever you feel ready, add your first check-in. Once a week is plenty.";
  if (latest.change === null)
    return "Your starting point is saved. The line gets clearer after a few check-ins.";

  const entry = measurements.find((item) => item.measured_on === latest.latest.date);
  const context = entry?.context ?? [];
  if (latest.change > 0) {
    if (context.includes("cycle"))
      return "Holding a little more water around your cycle is completely normal. It usually settles within a week.";
    if (context.includes("salty_meal"))
      return "Salty meals hold on to water for a day or two. This isn't fat gain.";
    if (context.includes("sore")) return "Sore muscles hold extra water while they repair and grow stronger.";
    return "Small rises like this are usually water, salt, sleep or hormones, not fat. The trend matters more than one day.";
  }

  const month = trendChange(points, 28, today);
  if (month !== null && month <= -2.5)
    return "Things are moving quickly. Make sure you're eating enough and feeling energised. Slow is lovely.";
  if (latest.change === 0)
    return "Holding steady. Your body may be swapping fat for muscle without the scale noticing.";
  return "Gently moving in your direction. Every little step counts.";
}

/** How far along the longer-term direction, from 0 to 100. Never negative. */
export function journeyPercent(start: number | null, goal: number | null, current: number | null) {
  if (start === null || goal === null || current === null || start === goal) return null;
  return Math.min(100, Math.max(0, Math.round(((start - current) / (start - goal)) * 100)));
}

export type Comparison = { metric: Metric; from: number | null; to: number | null; change: number | null };

/** First and last reading inside a period, for weekly and monthly summaries. */
export function comparePeriod(measurements: Measurement[], from: IsoDate, to: IsoDate): Comparison[] {
  return METRICS.map((metric) => {
    const points = seriesFor(measurements, metric).filter((point) => point.date <= to);
    const inside = points.filter((point) => point.date >= from);
    const end = inside.at(-1) ?? null;
    const start =
      points.filter((point) => point.date < from).at(-1) ?? (inside.length > 1 ? inside[0] : null);
    return {
      metric,
      from: start?.value ?? null,
      to: end?.value ?? null,
      change: start && end ? round(end.value - start.value, 1) : null,
    };
  });
}
