export type IslandPlot = "palm" | "tree" | "bush" | "empty";

/** What a month plants on her island, by how much she trained. */
export function islandPlotFor(workouts: number): IslandPlot {
  if (workouts >= 12) return "palm";
  if (workouts >= 6) return "tree";
  if (workouts >= 1) return "bush";
  return "empty";
}
