"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { EXERCISE_LIST, type ExerciseGuide } from "@/lib/exercise-library";
import { ExerciseFigure } from "./exercise-figure";

/** Our drawn exercises first, and always a way to write her own. */
export function ExercisePicker({
  onPick,
  onCreate,
}: {
  onPick: (guide: ExerciseGuide) => void;
  onCreate: (name: string) => void;
}) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const found = EXERCISE_LIST.filter((guide) =>
    `${guide.name} ${guide.muscles.join(" ")} ${guide.equipment}`.toLowerCase().includes(search),
  );
  return (
    <div>
      <div className="sticky top-0 z-10 -mx-1 bg-popover px-1 pb-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Search exercises"
            placeholder="Glutes, cable, plank"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="rounded-full pl-11"
          />
        </div>
      </div>
      <Button variant="soft" className="mb-3 w-full" onClick={() => onCreate(query.trim())}>
        <Plus aria-hidden /> Write my own
      </Button>
      <ul className="-mx-1.5">
        {found.map((guide) => (
          <li key={guide.key}>
            <button
              type="button"
              onClick={() => onPick(guide)}
              className="flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
            >
              <ExerciseFigure
                exerciseKey={guide.key}
                name={guide.name}
                animate={false}
                className="aspect-square size-14 shrink-0 rounded-xl"
              />
              <span className="min-w-0 flex-1">
                <span className="block leading-snug font-semibold">{guide.name}</span>
                <span className="block truncate text-[0.8125rem] text-muted-foreground">
                  {guide.muscles.join(", ")}
                </span>
              </span>
              <Plus className="size-5 shrink-0 text-rose-ink" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {found.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Not in the library yet. Write it yourself above.
        </p>
      ) : null}
    </div>
  );
}
