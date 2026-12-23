import * as React from "react";
import { clamp, cn } from "@/lib/utils";

interface RingProps {
  value: number;
  max: number;
  label: string;
  size?: number;
  stroke?: number;
  color?: string;
  className?: string;
  children?: React.ReactNode;
}

/** The ring never turns red. Past the target it simply stays full. */
export function ProgressRing({
  value,
  max,
  label,
  size = 176,
  stroke = 14,
  color = "var(--rose)",
  className,
  children,
}: RingProps) {
  const id = React.useId();
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const share = max > 0 ? clamp(value / max, 0, 1) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(clamp(value, 0, max))}
      aria-valuetext={`${Math.round(value)} of ${Math.round(max)}`}
      className={cn("relative grid shrink-0 place-items-center", className)}
      style={{ width: size, height: size }}
    >
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 size-full -rotate-90" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={color} />
            <stop offset="1" stopColor={`color-mix(in srgb, ${color} 62%, var(--peach-deep))`} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--track)"
          strokeWidth={stroke}
        />
        {share > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${id})`}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - share)}
            className="transition-[stroke-dashoffset] duration-1000 ease-petal"
          />
        ) : null}
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  );
}

export function ProgressBar({
  value,
  max,
  label,
  color = "var(--rose)",
  className,
}: {
  value: number;
  max: number;
  label: string;
  color?: string;
  className?: string;
}) {
  const share = max > 0 ? clamp(value / max, 0, 1) : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={Math.round(max)}
      aria-valuenow={Math.round(clamp(value, 0, max))}
      className={cn("h-2.5 w-full overflow-hidden rounded-full bg-track", className)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-petal"
        style={{ width: `${share * 100}%`, minWidth: share > 0 ? "0.625rem" : 0, background: color }}
      />
    </div>
  );
}
