"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";

const COLORS = ["#f4c7d5", "#d88ead", "#e9e2f7", "#fce8d9", "#f8dde5", "#c9bce6"];

interface Petal {
  id: number;
  left: number;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
  size: number;
  color: string;
}

const scatter = (count: number): Petal[] =>
  Array.from({ length: count }, (_, id) => ({
    id,
    left: Math.random() * 100,
    delay: Math.random() * 1.1,
    duration: 2.8 + Math.random() * 2.2,
    drift: (Math.random() - 0.5) * 160,
    spin: (Math.random() - 0.5) * 720,
    size: 12 + Math.random() * 14,
    color: COLORS[id % COLORS.length],
  }));

/** A soft shower of petals. Decorative, brief, and skipped when motion is reduced. */
export function PetalShower({ count = 34 }: { count?: number }) {
  const reduceMotion = useReducedMotion();
  const [petals] = useState(() => scatter(count));
  if (reduceMotion) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-70 overflow-hidden" aria-hidden>
      {petals.map((petal) => (
        <motion.svg
          key={petal.id}
          viewBox="0 0 20 28"
          className="absolute -top-10"
          style={{ left: `${petal.left}%`, width: petal.size }}
          initial={{ y: 0, x: 0, rotate: 0, opacity: 0 }}
          animate={{ y: "112dvh", x: petal.drift, rotate: petal.spin, opacity: [0, 1, 1, 0] }}
          transition={{ duration: petal.duration, delay: petal.delay, ease: "linear" }}
        >
          <path d="M10 28C-2 20-2 6 6 1 9-1 11-1 14 1 22 6 22 20 10 28Z" fill={petal.color} />
        </motion.svg>
      ))}
    </div>
  );
}
