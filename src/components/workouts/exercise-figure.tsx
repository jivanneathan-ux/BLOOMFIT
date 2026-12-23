"use client";

import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { sceneFor, type Scene } from "@/components/illustrations/exercise-scenes";
import { Figure } from "@/components/illustrations/figure";
import { BloomMark } from "@/components/illustrations/flower";
import { cn } from "@/lib/utils";

const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2);

/** Position in the movement after a number of seconds: up, pause, slower down, pause. */
function momentAt(motion: Scene["motion"], seconds: number) {
  if (motion === "cycle") return (seconds / 1.9) % 1;
  if (motion === "hold") return 0.5 + Math.sin(seconds * 1.6) * 0.5;
  const cycle = seconds % 4.4;
  if (cycle < 1.3) return ease(cycle / 1.3);
  if (cycle < 1.9) return 1;
  if (cycle < 3.9) return 1 - ease((cycle - 1.9) / 2);
  return 0;
}

/**
 * The exercise as a small looping drawing. It rests while off screen, and stays still
 * for anyone who prefers less motion. A still one always sits next to the exercise's
 * name, so screen readers skip it.
 */
export function ExerciseFigure({
  exerciseKey,
  name,
  animate = true,
  className,
}: {
  exerciseKey: string;
  name: string;
  animate?: boolean;
  className?: string;
}) {
  const scene = sceneFor(exerciseKey);
  const reduceMotion = useReducedMotion();
  const holder = useRef<HTMLDivElement>(null);
  const [moment, setMoment] = useState<number | null>(null);
  const moving = animate && !reduceMotion && scene !== null;
  const motion = scene?.motion;

  useEffect(() => {
    const element = holder.current;
    if (!moving || !element || !motion) return;
    let frame = 0;
    let started = 0;
    let last = 0;
    const draw = (now: number) => {
      started ||= now;
      // Thirty frames a second is smooth enough and kinder to the battery.
      if (now - last > 32) {
        last = now;
        setMoment(momentAt(motion, (now - started) / 1000));
      }
      frame = requestAnimationFrame(draw);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(draw);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [moving, motion]);

  return (
    <div
      ref={holder}
      className={cn(
        "relative aspect-4/3 overflow-hidden rounded-2xl bg-linear-to-br from-[#f8dde5] to-[#fce8d9] dark:from-[#e9c9d8] dark:to-[#ecd3c6]",
        className,
      )}
      aria-hidden={animate ? undefined : true}
    >
      {scene ? (
        <svg
          viewBox="0 0 240 180"
          className="absolute inset-0 size-full"
          role="img"
          aria-label={`Illustration of ${name}`}
        >
          <ellipse cx="120" cy="170" rx="96" ry="6" fill="#765365" opacity="0.08" />
          <Figure scene={scene} t={moving && moment !== null ? moment : scene.still} />
        </svg>
      ) : (
        <BloomMark className="absolute top-1/2 left-1/2 size-[42%] -translate-1/2" title={name} />
      )}
    </div>
  );
}
