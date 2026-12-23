import type { Enums } from "./supabase/database.types";

export type GrowthStage = Enums<"growth_stage">;

export const GROWTH_STAGES: { stage: GrowthStage; name: string; note: string }[] = [
  { stage: "seed", name: "Seed", note: "Everything lovely starts small." },
  { stage: "sprout", name: "Small sprout", note: "Your first leaves are showing." },
  { stage: "plant", name: "Growing plant", note: "Strong roots, new leaves." },
  { stage: "bud", name: "Flower bud", note: "Almost ready to open." },
  { stage: "bloom", name: "Full bloom", note: "Look at what you grew." },
];

export const stageInfo = (stage: GrowthStage) =>
  GROWTH_STAGES.find((entry) => entry.stage === stage) ?? GROWTH_STAGES[0];

/** How points are earned. Mirrors private.daily_points() in the database. */
export const GROWTH_SOURCES = [
  { label: "Finishing a workout", points: "+12" },
  { label: "Logging a meal", points: "+2 each, up to 3" },
  { label: "Reaching your protein target", points: "+4" },
  { label: "Reaching your water goal", points: "+4, or +2 halfway" },
  { label: "Completing a habit", points: "+1 each" },
  { label: "Recovery habits", points: "+1 extra each" },
] as const;

export interface Growth {
  points: number;
  stage: GrowthStage;
  stage_from: number;
  next_at: number | null;
}

/** Progress towards the next stage, from 0 to 100. */
export const stageProgress = ({ points, stage_from, next_at }: Growth) =>
  next_at === null ? 100 : Math.min(100, Math.round(((points - stage_from) / (next_at - stage_from)) * 100));

export interface Badge {
  badge_key: string;
  period: "week" | "month" | "lifetime";
  period_start: string;
}

export interface BadgeInfo {
  title: string;
  description: string;
  icon:
    | "flower"
    | "dumbbell"
    | "droplets"
    | "egg"
    | "notebook"
    | "moon"
    | "sparkles"
    | "trophy"
    | "sun"
    | "heart";
}

export const BADGES: Record<string, BadgeInfo> = {
  first_workout: { title: "The first one", description: "Your very first workout here.", icon: "heart" },
  week_first_petal: { title: "First petal", description: "You showed up this week.", icon: "flower" },
  week_strong: { title: "Strong week", description: "Three workouts in one week.", icon: "dumbbell" },
  week_powerful: { title: "Powerful week", description: "Five workouts in one week.", icon: "trophy" },
  week_protein: { title: "Well nourished", description: "Reached your protein on four days.", icon: "egg" },
  week_hydration: {
    title: "Fresh as dew",
    description: "Reached your water goal on five days.",
    icon: "droplets",
  },
  week_journal: { title: "Dear diary", description: "Logged meals on five days.", icon: "notebook" },
  week_recovery: {
    title: "Rest is strength",
    description: "Looked after your recovery on three days.",
    icon: "moon",
  },
  week_habits: {
    title: "Gentle rhythm",
    description: "Completed most of your habits this week.",
    icon: "sparkles",
  },
  week_new_best: { title: "New best", description: "Lifted more than ever before.", icon: "trophy" },
  month_sprout: { title: "Small sprout", description: "This month's flower has leaves.", icon: "flower" },
  month_plant: {
    title: "Growing plant",
    description: "This month's flower is growing strong.",
    icon: "flower",
  },
  month_bud: { title: "Flower bud", description: "This month's flower is about to open.", icon: "flower" },
  month_bloom: { title: "Full bloom", description: "You grew a whole flower this month.", icon: "flower" },
  month_dozen: { title: "A dozen workouts", description: "Twelve sessions in one month.", icon: "dumbbell" },
  month_sunny: {
    title: "Twenty sunny days",
    description: "Looked after yourself on twenty days.",
    icon: "sun",
  },
  rhythm_2: {
    title: "Two-week rhythm",
    description: "Two steady training weeks in a row.",
    icon: "sparkles",
  },
  rhythm_4: { title: "Four-week rhythm", description: "A whole month of steady weeks.", icon: "sparkles" },
  rhythm_8: { title: "Eight-week rhythm", description: "Eight steady weeks in a row.", icon: "trophy" },
  rhythm_12: { title: "Twelve-week rhythm", description: "Twelve steady weeks in a row.", icon: "trophy" },
};

export const badgeInfo = (key: string): BadgeInfo =>
  BADGES[key] ?? { title: "A little win", description: "Something worth celebrating.", icon: "flower" };
