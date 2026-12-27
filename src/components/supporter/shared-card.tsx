import { Flower3D } from "@/components/garden/flower-3d";
import { BadgeIcon } from "@/components/shared/badge-icon";
import { MomentPrompts } from "@/components/supporter/moment-prompts";
import { Card, CardHeader } from "@/components/ui/card";
import type { SharedSummary } from "@/lib/data/notes";
import type { CelebrationMoment } from "@/lib/moments";
import { stageProgress } from "@/lib/rewards";
import { formatDate } from "@/lib/dates";
import { flowerForMonthKey } from "@/lib/flower";
import { badgeInfo, stageInfo } from "@/lib/rewards";
import { compactNumber, plainName, plural, wholeNumber } from "@/lib/utils";

/** Only what she chose to share. Totals, never entries. */
export function SharedCard({ summary, moments }: { summary: SharedSummary; moments: CelebrationMoment[] }) {
  const { growth, badges, workouts, habits, water, nutrition, weight } = summary;
  const facts = [
    workouts
      ? {
          label: "Workouts this week",
          value: `${workouts.completed}`,
          note: workouts.planned > 0 ? `of ${workouts.planned} planned` : "",
        }
      : null,
    workouts && workouts.rhythm_weeks > 1
      ? { label: "Steady weeks in a row", value: `${workouts.rhythm_weeks}`, note: "" }
      : null,
    habits
      ? {
          label: "Habits this week",
          value: `${habits.done}`,
          note: habits.possible > 0 ? `of ${habits.possible}` : "",
        }
      : null,
    water
      ? { label: "Water goal reached", value: `${water.goal_days}`, note: `of ${plural(water.days, "day")}` }
      : null,
    nutrition && nutrition.average_calories !== null
      ? { label: "Average calories", value: wholeNumber(nutrition.average_calories), note: "kcal" }
      : null,
    nutrition && nutrition.average_protein_g !== null
      ? { label: "Average protein", value: wholeNumber(nutrition.average_protein_g), note: "g" }
      : null,
    weight
      ? {
          label: "Latest weight",
          value: compactNumber(weight.latest_kg),
          note: `kg, ${formatDate(weight.measured_on, "short")}`,
        }
      : null,
  ].filter((fact) => fact !== null);
  const nothing = !growth && !badges && facts.length === 0;

  return (
    <Card>
      <CardHeader
        title={`${plainName(summary.name)}'s week`}
        description={nothing ? undefined : "What she chose to share with you"}
      />
      {nothing ? (
        <p className="text-muted-foreground">
          Nothing is shared right now, and that&apos;s hers to decide. Your notes mean more than any number.
        </p>
      ) : null}
      {growth ? (
        <figure className="mb-5 rounded-2xl bg-linear-to-b from-hero-from to-hero-via py-5 text-center">
          <Flower3D
            stage={growth.stage}
            progress={stageProgress(growth)}
            flower={flowerForMonthKey(summary.today)}
            interactive={false}
            className="mx-auto h-44 w-full max-w-56"
          />
          <figcaption>
            <span className="font-display block text-2xl font-semibold">{stageInfo(growth.stage).name}</span>
            <span className="text-sm text-muted-foreground">
              Her {flowerForMonthKey(summary.today).name.toLowerCase()} this month
            </span>
          </figcaption>
        </figure>
      ) : null}
      <MomentPrompts moments={moments} />
      {facts.length > 0 ? (
        <dl className="grid grid-cols-2 gap-x-4 gap-y-4">
          {facts.map(({ label, value, note }) => (
            <div key={label}>
              <dt className="text-[0.8125rem] text-muted-foreground">{label}</dt>
              <dd>
                <span className="numeral text-[2rem] leading-tight">{value}</span>
                {note ? <span className="text-sm text-muted-foreground"> {note}</span> : null}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {badges && badges.length > 0 ? (
        <ul className="mt-5 grid grid-cols-3 gap-x-2 gap-y-4 border-t border-border pt-5 text-center">
          {badges.slice(0, 6).map((badge) => (
            <li key={`${badge.badge_key}-${badge.period_start}`}>
              <BadgeIcon badgeKey={badge.badge_key} className="mx-auto" />
              <span className="mt-1.5 block text-[0.8125rem] leading-tight font-semibold">
                {badgeInfo(badge.badge_key).title}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
