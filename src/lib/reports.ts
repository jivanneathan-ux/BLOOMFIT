import type { PeriodStats } from "./data/summary";
import { plural } from "./utils";

/** Opens a summary with what went well. Quiet weeks get a kind word and nothing else. */
export function summaryWords(
  stats: PeriodStats,
  { period, running }: { period: "week" | "month"; running: boolean },
): { title: string; text: string } {
  const wins: string[] = [];
  if (stats.workouts > 0) wins.push(`finished ${plural(stats.workouts, "workout")}`);
  if (stats.proteinDays > 0) wins.push(`reached your protein on ${plural(stats.proteinDays, "day")}`);
  if (stats.waterDays > 0) wins.push(`drank plenty of water on ${plural(stats.waterDays, "day")}`);
  if (wins.length === 0 && stats.habitsDone > 0) wins.push(`completed ${plural(stats.habitsDone, "habit")}`);
  if (wins.length === 0 && stats.daysLogged > 0)
    wins.push(`logged your meals on ${plural(stats.daysLogged, "day")}`);

  if (wins.length === 0) {
    return running
      ? {
          title: "A fresh page",
          text: `Your ${period} fills itself in as you go. There's nothing to catch up on.`,
        }
      : {
          title: "A quiet one",
          text: `Some ${period}s are for resting. You came back, and that's what matters.`,
        };
  }
  const listed = wins.length === 1 ? wins[0] : `${wins.slice(0, -1).join(", ")} and ${wins.at(-1)}`;
  const strong = stats.workouts >= (period === "week" ? 3 : 12);
  return {
    title: running
      ? strong
        ? "What a lovely rhythm"
        : `Your ${period} so far`
      : strong
        ? `A strong ${period}`
        : `A ${period} worth keeping`,
    text: `You ${listed}.`,
  };
}
