import Link from "next/link";
import { ExerciseFigure } from "./exercise-figure";
import { Card, CardHeader } from "@/components/ui/card";
import type { PersonalRecord } from "@/lib/data/workouts";
import { formatDate } from "@/lib/dates";
import { describeBest } from "@/lib/workouts";

function Best({ record }: { record: PersonalRecord }) {
  const { value, detail } = describeBest(record);
  return (
    <span className="shrink-0 text-right">
      <span className="numeral text-xl">{value}</span>
      {detail ? <span className="text-xs text-muted-foreground"> {detail}</span> : null}
    </span>
  );
}

export function RecordsCard({ records, limit }: { records: PersonalRecord[]; limit?: number }) {
  const shown = limit ? records.slice(0, limit) : records;
  return (
    <Card>
      <CardHeader
        title="Personal bests"
        description={
          records.length > 0 ? "From every workout you finished" : "They appear here after your first workout"
        }
        className={records.length > 0 ? "mb-2" : "mb-0"}
      />
      <ul className="-mx-1.5">
        {shown.map((record) => (
          <li key={record.exercise_key}>
            <Link
              href={`/workouts/exercises/${record.exercise_key}`}
              className="flex items-center gap-3 rounded-xl p-1.5 transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
            >
              <ExerciseFigure
                exerciseKey={record.exercise_key}
                name={record.exercise_name}
                animate={false}
                className="aspect-square size-12 shrink-0 rounded-xl"
              />
              <span className="min-w-0 flex-1">
                <span className="block leading-snug font-semibold">{record.exercise_name}</span>
                <span className="block text-[0.8125rem] text-muted-foreground">
                  {formatDate(record.achieved_on, "medium")}
                </span>
              </span>
              <Best record={record} />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
