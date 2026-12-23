/**
 * Calendar dates are plain "YYYY-MM-DD" strings in her own time zone. All arithmetic
 * is done in UTC on those strings, so daylight saving and server location never matter.
 */
export type IsoDate = string;

const LOCALE = "en-GB";
const DAY_MS = 86_400_000;

const toUtc = (date: IsoDate) => new Date(`${date}T00:00:00Z`);
const fromUtc = (date: Date): IsoDate => date.toISOString().slice(0, 10);

export function isIsoDate(value: unknown): value is IsoDate {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = toUtc(value);
  return !Number.isNaN(parsed.getTime()) && fromUtc(parsed) === value;
}

export function dateInZone(timeZone: string, at: Date): IsoDate {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

/** Minutes since midnight on her clock. */
export function minutesInZone(timeZone: string, at: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const read = (type: "hour" | "minute") => Number(parts.find((part) => part.type === type)?.value ?? 0);
  return read("hour") * 60 + read("minute");
}

/** "8:05 am" on her clock. */
export const timeInZone = (timeZone: string, at: Date) =>
  new Intl.DateTimeFormat(LOCALE, { timeZone, hour: "numeric", minute: "2-digit", hour12: true }).format(at);

export const addDays = (date: IsoDate, days: number): IsoDate =>
  fromUtc(new Date(toUtc(date).getTime() + days * DAY_MS));

/** Whole days from a to b. Positive when b is later. */
export const diffDays = (a: IsoDate, b: IsoDate) =>
  Math.round((toUtc(b).getTime() - toUtc(a).getTime()) / DAY_MS);

/** 1 is Monday, 7 is Sunday. */
export const weekdayOf = (date: IsoDate) => toUtc(date).getUTCDay() || 7;

export const startOfWeek = (date: IsoDate) => addDays(date, 1 - weekdayOf(date));

export const weekDates = (date: IsoDate): IsoDate[] => {
  const monday = startOfWeek(date);
  return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
};

export const startOfMonth = (date: IsoDate): IsoDate => `${date.slice(0, 7)}-01`;

export const addMonths = (date: IsoDate, months: number): IsoDate => {
  const first = toUtc(startOfMonth(date));
  return fromUtc(new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + months, 1)));
};

export const endOfMonth = (date: IsoDate): IsoDate => addDays(addMonths(date, 1), -1);

export const clampDate = (date: IsoDate, min: IsoDate, max: IsoDate) =>
  date < min ? min : date > max ? max : date;

const FORMATS = {
  full: { weekday: "long", day: "numeric", month: "long" },
  long: { day: "numeric", month: "long", year: "numeric" },
  medium: { weekday: "short", day: "numeric", month: "short" },
  short: { day: "numeric", month: "short" },
  shortYear: { day: "numeric", month: "short", year: "numeric" },
  month: { month: "long", year: "numeric" },
  monthName: { month: "long" },
  monthShort: { month: "short" },
  weekday: { weekday: "long" },
  weekdayShort: { weekday: "short" },
  dayNumber: { day: "numeric" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export const formatDate = (date: IsoDate, format: keyof typeof FORMATS = "medium") =>
  new Intl.DateTimeFormat(LOCALE, { ...FORMATS[format], timeZone: "UTC" }).format(toUtc(date));

export function formatRange(from: IsoDate, to: IsoDate) {
  return from.slice(0, 7) === to.slice(0, 7)
    ? `${formatDate(from, "dayNumber")}–${formatDate(to, "short")}`
    : `${formatDate(from, "short")} – ${formatDate(to, "short")}`;
}

/** "Today", "Yesterday", "Tomorrow" or "Mon, 21 Dec". */
export function relativeDay(date: IsoDate, today: IsoDate) {
  const days = diffDays(today, date);
  if (days === 0) return "Today";
  if (days === -1) return "Yesterday";
  if (days === 1) return "Tomorrow";
  return formatDate(date, "medium");
}

/** For moments such as "sent on 22 Dec, 9:05 pm", shown in her time zone. */
export const formatMoment = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat(LOCALE, {
    timeZone,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(iso));

export function greetingFor(hour: number) {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 18) return "Good afternoon";
  if (hour >= 18 && hour < 23) return "Good evening";
  return "Hello";
}

/** A stable number for a date, used to rotate daily messages without randomness. */
export const dayIndex = (date: IsoDate) => Math.floor(toUtc(date).getTime() / DAY_MS);
