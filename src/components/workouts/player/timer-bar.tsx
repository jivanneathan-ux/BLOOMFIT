"use client";

import { useEffect } from "react";
import { SkipForward, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { chime } from "@/lib/chime";
import { holdAt, type HoldStep } from "@/lib/session";
import { formatClock, type PlannedExercise } from "@/lib/workouts";
import { cn } from "@/lib/utils";

const SIZE = 64;
const RADIUS = 28;
const LENGTH = 2 * Math.PI * RADIUS;

function Ring({ share, seconds, color = "var(--rose)" }: { share: number; seconds: number; color?: string }) {
  return (
    <div className="relative grid size-16 shrink-0 place-items-center">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={SIZE / 2} cy={SIZE / 2} r={RADIUS} fill="none" stroke="var(--track)" strokeWidth="6" />
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - share)}
          className="transition-[stroke-dashoffset] duration-200 ease-linear"
        />
      </svg>
      {/* Digits of one width keep the time still. With tabular-nums this font turns old-style. */}
      <span className="numeral relative flex text-xl">
        {[...formatClock(seconds)].map((character, index) => (
          <span key={index} className={character === ":" ? undefined : "w-[0.5em] text-center"}>
            {character}
          </span>
        ))}
      </span>
    </div>
  );
}

const RESERVE = [
  { value: 0, label: "0" },
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4+" },
];
const reserveNote = (value: number) =>
  value === 0
    ? "A big effort. Rest as long as you need."
    : value <= 3
      ? "Just right. That's how strength grows."
      : "Plenty left. There's room to grow next time.";

/** Rest countdown, with an optional question about how the set felt. */
export function RestBar({
  remaining,
  seconds,
  next,
  asksReserve,
  reserve,
  onReserve,
  onMore,
  onSkip,
}: {
  remaining: number;
  seconds: number;
  next: string;
  asksReserve: boolean;
  reserve: number | null;
  onReserve: (value: number) => void;
  onMore: () => void;
  onSkip: () => void;
}) {
  const left = Math.min(seconds, Math.ceil(remaining / 1000));
  return (
    <div>
      <div className="flex items-center gap-3">
        <Ring share={seconds > 0 ? remaining / (seconds * 1000) : 0} seconds={left} />
        <div className="min-w-0 flex-1" role="timer" aria-label={`Rest, ${left} seconds left`}>
          <p className="font-semibold">Rest and breathe</p>
          <p className="truncate text-[0.8125rem] text-muted-foreground">{next}</p>
        </div>
        <Button variant="soft" size="sm" className="px-3" onClick={onMore} aria-label="15 seconds more">
          +15
        </Button>
        <Button variant="outline" size="icon-sm" onClick={onSkip} aria-label="Skip the rest">
          <SkipForward className="fill-current" aria-hidden />
        </Button>
      </div>
      {asksReserve ? (
        <div className="mt-3 flex min-h-9 items-center justify-between gap-2 border-t border-border pt-3">
          {reserve === null ? (
            <>
              <p id="reserve" className="text-[0.8125rem] leading-snug text-muted-foreground">
                Reps you still had in you?
              </p>
              <div role="group" aria-labelledby="reserve" className="flex shrink-0 gap-1">
                {RESERVE.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => onReserve(value)}
                    className="grid size-9 place-items-center rounded-full bg-muted text-sm font-semibold transition-transform outline-none focus-visible:ring-4 focus-visible:ring-ring/35 active:scale-90"
                  >
                    {label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="text-[0.8125rem] text-muted-foreground" aria-live="polite">
              {reserveNote(reserve)}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Counts a plank, a stretch or a walk, and says when to change sides. */
export function HoldBar({
  exercise,
  steps,
  elapsed,
  sound,
  onStop,
}: {
  exercise: PlannedExercise;
  steps: HoldStep[];
  elapsed: number;
  sound: boolean;
  onStop: () => void;
}) {
  const current = holdAt(steps, elapsed) ?? {
    index: steps.length - 1,
    step: steps[steps.length - 1],
    remaining: 0,
  };
  const { index, step, remaining } = current;

  useEffect(() => {
    if (sound && index > 0) chime();
  }, [index, sound]);

  return (
    <div className="flex items-center gap-3">
      <Ring
        share={remaining / step.seconds}
        seconds={remaining}
        color={step.work ? "var(--lavender-deep)" : "var(--peach-deep)"}
      />
      <div className="min-w-0 flex-1">
        <p className={cn("font-semibold", !step.work && "text-peach-ink")} aria-live="assertive">
          {step.label}
        </p>
        <p className="truncate text-[0.8125rem] text-muted-foreground">{exercise.name}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onStop}>
        <Square className="fill-current" aria-hidden /> Stop
      </Button>
    </div>
  );
}
