/**
 * The little sequence that follows a finished workout: shower, eat, water,
 * rest. Shown as a tick-off card on her celebration screen, and — when she
 * switches “After workouts” reminders on — delivered as gentle phone nudges
 * at the times below. Written the way a boyfriend would say it: caring,
 * never bossy.
 */
export const CARE_STEPS = ["shower", "eat", "water", "rest"] as const;
export type CareStep = (typeof CARE_STEPS)[number];

export interface CareStepInfo {
  /** Minutes after she finishes when this step comes up. */
  minutes: number;
  label: string;
  /** The line under the tick box on the aftercare card. */
  blurb: string;
  /** Phone push copy, or null for steps that only live on the card. */
  push: { title: string; body: string } | null;
}

export const CARE_STEP_INFO: Record<CareStep, CareStepInfo> = {
  shower: {
    minutes: 5,
    label: "Shower",
    blurb: "Warm water, clean clothes, that just-trained feeling gone.",
    push: {
      title: "Time for a shower 🚿",
      body: "You earned it, beautiful. Go warm up under the water — I'll be here when you're back.",
    },
  },
  eat: {
    minutes: 30,
    label: "Eat something proper",
    blurb: "Protein and something warm if you can. Your muscles rebuild while you rest.",
    push: {
      title: "Now eat, beautiful 🍽️",
      body: "Something with protein, please — tell me what you fancy and I'll love that for you.",
    },
  },
  water: {
    minutes: 45,
    label: "Water",
    blurb: "A big glass, slowly. Future-you says thanks.",
    push: null,
  },
  rest: {
    minutes: 60,
    label: "Feet up, rest",
    blurb: "Stretch a little if you feel like it, then put your feet up. Rest is training too.",
    push: {
      title: "Feet up time 🌙",
      body: "Water in hand, feet up, nothing else to prove today. You did the hard part already.",
    },
  },
};

/** When a step falls due, given the moment she finished. */
export function careDueAt(finishedAt: Date, step: CareStep): Date {
  return new Date(finishedAt.getTime() + CARE_STEP_INFO[step].minutes * 60_000);
}

/** “in about 5 minutes” / “about half an hour later” for the card. */
export function careWhenLabel(step: CareStep): string {
  const minutes = CARE_STEP_INFO[step].minutes;
  if (minutes <= 1) return "right away";
  if (minutes < 60) return `about ${minutes} min after`;
  if (minutes === 60) return "about 1 hour after";
  return `about ${minutes / 60} hours after`;
}

/** Whether an ISO timestamp is within the last `hours` — e.g. she finished just now. */
export function withinLastHours(iso: string | null, hours: number): boolean {
  return iso !== null && Date.now() - new Date(iso).getTime() < hours * 60 * 60_000;
}

export const isCareStep = (value: string): value is CareStep =>
  (CARE_STEPS as readonly string[]).includes(value);
