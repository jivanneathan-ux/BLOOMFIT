import type { GrowthStage } from "./rewards";

export interface FlowerPose {
  /** Stem height as a fraction of full growth. */
  stem: number;
  /** Flower head size as a fraction of full bloom. */
  head: number;
  /** Leaves as a fraction of full size. */
  leaf: number;
  /** Petals opening, 0 tight bud to 1 fully open. */
  open: number;
}

const STAGE_ORDER: GrowthStage[] = ["seed", "sprout", "plant", "bud", "bloom"];

const lerp = (from: number, to: number, amount: number) => from + (to - from) * amount;

function along(values: number[], stage: GrowthStage, progress01: number) {
  const index = Math.max(0, STAGE_ORDER.indexOf(stage));
  if (index >= values.length - 1) return values[values.length - 1];
  const amount = Math.min(1, Math.max(0, progress01));
  if (amount <= 0) return values[index];
  if (amount >= 1) return values[index + 1];
  return lerp(values[index], values[index + 1], amount);
}

/**
 * The month's flower. December is a tulip; every other month grows its own
 * species, with its own petal shape, colours and centre. The growth stages
 * above stay the same — only the flower changes.
 */
export type MonthFlowerKey =
  | "snowdrop"
  | "rose"
  | "dandelion"
  | "orchid"
  | "lily"
  | "sunflower"
  | "daisy"
  | "lavender"
  | "peony"
  | "marigold"
  | "chrysanthemum"
  | "tulip";

export type FlowerCentre = "dome" | "disc" | "cone" | "stamens" | "spike";

export interface MonthFlower {
  key: MonthFlowerKey;
  name: string;
  note: string;
  /** Petal colours: [outer, inner] as CSS hex, shared by the 3D and flat flowers. */
  petal: [string, string];
  centre: string;
  centreKind: FlowerCentre;
  outerCount: number;
  innerCount: number;
  /** Petal geometry, in the flower's own units. */
  petalWidth: number;
  petalLength: number;
  petalCurl: number;
  /** Petal tilt (radians from the stem axis) shut, and fully open. */
  tiltClosed: number;
  tiltOpen: number;
  /** How far the head tips toward her. */
  headTilt: number;
}

const tulip: MonthFlower = {
  key: "tulip",
  name: "Tulip",
  note: "A perfect cup, saved for the darkest month.",
  petal: ["#efaac6", "#f8c8da"],
  centre: "#f3b57e",
  centreKind: "dome",
  outerCount: 8,
  innerCount: 5,
  petalWidth: 0.5,
  petalLength: 0.72,
  petalCurl: 0.14,
  tiltClosed: 0.16,
  tiltOpen: 1.3,
  headTilt: 0.55,
};

export const TULIP_FLOWER: MonthFlower = tulip;

export const MONTH_FLOWERS: MonthFlower[] = [
  {
    key: "snowdrop",
    name: "Snowdrop",
    note: "The first flower of the year, white through the frost.",
    petal: ["#fdfcf6", "#dcebc9"],
    centre: "#8fbf7a",
    centreKind: "dome",
    outerCount: 3,
    innerCount: 3,
    petalWidth: 0.36,
    petalLength: 0.52,
    petalCurl: 0.1,
    tiltClosed: 0.85,
    tiltOpen: 1.15,
    headTilt: -0.5,
  },
  {
    key: "rose",
    name: "Rose",
    note: "For her, in February and always.",
    petal: ["#d94f7a", "#f08bb0"],
    centre: "#b8325e",
    centreKind: "cone",
    outerCount: 7,
    innerCount: 5,
    petalWidth: 0.56,
    petalLength: 0.6,
    petalCurl: 0.16,
    tiltClosed: 0.12,
    tiltOpen: 1.05,
    headTilt: 0.5,
  },
  {
    key: "dandelion",
    name: "Dandelion",
    note: "Pure sunshine, in the month the clocks spring forward.",
    petal: ["#f6c945", "#ffd94d"],
    centre: "#d9a522",
    centreKind: "dome",
    outerCount: 18,
    innerCount: 0,
    petalWidth: 0.16,
    petalLength: 0.44,
    petalCurl: 0.06,
    tiltClosed: 0.2,
    tiltOpen: 1.45,
    headTilt: 0.65,
  },
  {
    key: "orchid",
    name: "Orchid",
    note: "Delicate, dramatic, and quietly proud of itself.",
    petal: ["#e8b4dd", "#d96bb4"],
    centre: "#a12372",
    centreKind: "cone",
    outerCount: 5,
    innerCount: 2,
    petalWidth: 0.64,
    petalLength: 0.66,
    petalCurl: 0.12,
    tiltClosed: 0.18,
    tiltOpen: 1.25,
    headTilt: 0.45,
  },
  {
    key: "lily",
    name: "Lily",
    note: "Tall trumpets that open like they mean it.",
    petal: ["#f7e3ee", "#f2b8d0"],
    centre: "#e8903c",
    centreKind: "stamens",
    outerCount: 6,
    innerCount: 6,
    petalWidth: 0.34,
    petalLength: 0.95,
    petalCurl: 0.22,
    tiltClosed: 0.14,
    tiltOpen: 1.5,
    headTilt: 0.6,
  },
  {
    key: "sunflower",
    name: "Sunflower",
    note: "It turns to follow the sun. She gets it.",
    petal: ["#f7b731", "#ffc94d"],
    centre: "#7a4a21",
    centreKind: "disc",
    outerCount: 16,
    innerCount: 0,
    petalWidth: 0.22,
    petalLength: 0.62,
    petalCurl: 0.08,
    tiltClosed: 0.25,
    tiltOpen: 1.42,
    headTilt: 0.7,
  },
  {
    key: "daisy",
    name: "Daisy",
    note: "Simple, bright, impossible not to smile at.",
    petal: ["#ffffff", "#fff6e8"],
    centre: "#f2b93c",
    centreKind: "dome",
    outerCount: 12,
    innerCount: 0,
    petalWidth: 0.24,
    petalLength: 0.55,
    petalCurl: 0.07,
    tiltClosed: 0.2,
    tiltOpen: 1.4,
    headTilt: 0.6,
  },
  {
    key: "lavender",
    name: "Lavender",
    note: "Calm in a purple spike — breathe in, shoulders down.",
    petal: ["#9b7ed9", "#b79ced"],
    centre: "#7c5fc0",
    centreKind: "spike",
    outerCount: 0,
    innerCount: 0,
    petalWidth: 0.2,
    petalLength: 0.3,
    petalCurl: 0.08,
    tiltClosed: 0.3,
    tiltOpen: 0.9,
    headTilt: 0.35,
  },
  {
    key: "peony",
    name: "Peony",
    note: "Soft layers of blush, opening slower than all of them.",
    petal: ["#f6a8c1", "#fbd0dd"],
    centre: "#e8d27a",
    centreKind: "dome",
    outerCount: 10,
    innerCount: 8,
    petalWidth: 0.5,
    petalLength: 0.55,
    petalCurl: 0.15,
    tiltClosed: 0.14,
    tiltOpen: 1.15,
    headTilt: 0.55,
  },
  {
    key: "marigold",
    name: "Marigold",
    note: "A little orange sun for the autumn days.",
    petal: ["#f08a24", "#f7b733"],
    centre: "#d96c14",
    centreKind: "dome",
    outerCount: 18,
    innerCount: 12,
    petalWidth: 0.3,
    petalLength: 0.32,
    petalCurl: 0.1,
    tiltClosed: 0.2,
    tiltOpen: 0.95,
    headTilt: 0.55,
  },
  {
    key: "chrysanthemum",
    name: "Chrysanthemum",
    note: "A firework of petals to close the growing year.",
    petal: ["#b388e2", "#d3bdf2"],
    centre: "#8e6cc9",
    centreKind: "dome",
    outerCount: 16,
    innerCount: 10,
    petalWidth: 0.18,
    petalLength: 0.7,
    petalCurl: 0.18,
    tiltClosed: 0.18,
    tiltOpen: 1.35,
    headTilt: 0.6,
  },
  tulip,
];

/** monthNumber is 1 (January) to 12 (December). Unknown months grow a tulip. */
export function flowerForMonthNumber(monthNumber: number): MonthFlower {
  const index = Math.round(monthNumber) - 1;
  return MONTH_FLOWERS[index] ?? tulip;
}

/** Accepts a month key like "2026-12" or a date like "2026-12-01". */
export function flowerForMonthKey(monthKey: string): MonthFlower {
  const match = /^\d{4}-(\d{2})/.exec(monthKey);
  return match ? flowerForMonthNumber(Number(match[1])) : tulip;
}

export function monthFlower(key: MonthFlowerKey): MonthFlower {
  return MONTH_FLOWERS.find((flower) => flower.key === key) ?? tulip;
}

/**
 * How grown the 3D flower looks for a stage and the progress through it.
 * The stem and leaves arrive first; the head stays a tight bud until the
 * bud stage, then opens as she approaches bloom and finishes there.
 */
export function flowerPose(stage: GrowthStage, progress01: number): FlowerPose {
  const progress = Math.min(1, Math.max(0, progress01));
  const index = Math.max(0, STAGE_ORDER.indexOf(stage));
  const openBase = along([0, 0, 0.1, 0.38, 0.82], stage, progress);
  return {
    stem: along([0.16, 0.42, 0.7, 0.9, 1], stage, progress),
    head: along([0, 0.3, 0.52, 0.78, 1], stage, progress),
    leaf: along([0, 0.45, 0.75, 0.92, 1], stage, progress),
    open: index >= STAGE_ORDER.length - 1 ? Math.min(1, openBase + 0.18 * progress) : openBase,
  };
}
