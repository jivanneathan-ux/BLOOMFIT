import { diffDays, weekDates, type IsoDate } from "./dates";
import { badgeInfo } from "./rewards";

/** The slice of her shared summary that a celebration can be built from. */
export interface MomentSource {
  today: IsoDate;
  badges?: { badge_key: string; period_start: string; earned_at: string }[];
  workouts?: { completed: number; planned: number; rhythm_weeks: number } | null;
  water?: { goal_days: number; days: number };
}

export interface CelebrationMoment {
  /** Stable across visits within the week it belongs to, so it can be dismissed. */
  id: string;
  title: string;
  detail: string;
  /** A ready-to-send note the supporter can edit in his own words. */
  draft: string;
}

/**
 * The moments in her shared week that are worth a word from him: a fresh
 * badge, every planned workout done, a water-goal streak, a steady-weeks
 * milestone. At most two, freshest pride first. Only ever built from what
 * she chose to share.
 */
export function celebrationMoments(summary: MomentSource): CelebrationMoment[] {
  const moments: CelebrationMoment[] = [];
  const week = weekDates(summary.today)[0];

  const fresh = (summary.badges ?? [])
    .filter((badge) => {
      const age = diffDays(badge.earned_at.slice(0, 10) as IsoDate, summary.today);
      return age >= 0 && age <= 6;
    })
    .sort((a, b) => b.earned_at.localeCompare(a.earned_at))[0];
  if (fresh) {
    const { title } = badgeInfo(fresh.badge_key);
    moments.push({
      id: `badge:${fresh.badge_key}:${fresh.period_start}`,
      title: `New badge: ${title}`,
      detail: `She earned “${title}” this week.`,
      draft: `I saw you earned ${title} — I'm so proud of you. Keep blooming. 🌸`,
    });
  }

  const { workouts, water } = summary;
  if (workouts && workouts.planned > 0 && workouts.completed >= workouts.planned) {
    moments.push({
      id: `workouts:${week}`,
      title: "Every planned workout done",
      detail:
        workouts.planned === 1
          ? "Her one planned session this week is done."
          : `All ${workouts.planned} planned sessions this week are done.`,
      draft: "Every workout done this week — and still showing up for yourself. I'm so proud of you. 💪",
    });
  }

  if (water && water.days >= 3 && water.goal_days === water.days) {
    moments.push({
      id: `water:${week}`,
      title: "Water goal every logged day",
      detail: `She hit her water goal on all ${water.days} days she logged this week.`,
      draft: "Hydrated, glowing, unstoppable. Love seeing you look after yourself like this. 💧",
    });
  }

  if (workouts && workouts.rhythm_weeks >= 4 && workouts.rhythm_weeks % 4 === 0) {
    moments.push({
      id: `rhythm:${week}`,
      title: `${workouts.rhythm_weeks} steady weeks`,
      detail: `Her workout rhythm is ${workouts.rhythm_weeks} weeks long.`,
      draft: `${workouts.rhythm_weeks} weeks of showing up for yourself. That kind of steady is beautiful to watch. 🌷`,
    });
  }

  return moments.slice(0, 2);
}
