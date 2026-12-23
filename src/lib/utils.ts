import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** Rounds away floating point noise: 0.1 + 0.2 becomes 0.3. */
export const round = (value: number, decimals = 0) => {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
};

export const percent = (part: number, whole: number) =>
  whole > 0 ? clamp(Math.round((part / whole) * 100), 0, 100) : 0;

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/** 7.5 stays 7.5 and 7.0 becomes 7. */
export const compactNumber = (value: number, decimals = 1) =>
  new Intl.NumberFormat("en-MY", { maximumFractionDigits: decimals }).format(value);

export const wholeNumber = (value: number) =>
  new Intl.NumberFormat("en-MY", { maximumFractionDigits: 0 }).format(value);

/** A display name without its emoji, for use inside a sentence. */
export const plainName = (name: string) =>
  name
    .replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\uFE0F\u200D]/gu, "")
    .replace(/\s+/g, " ")
    .trim() || "beautiful";
