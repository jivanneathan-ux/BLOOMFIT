export interface Guide {
  steps: string[];
  cue: string | null;
  easier: string | null;
}

/** Numbered steps, one thing to feel and a gentler version. */
export function ExerciseGuideText({ guide }: { guide: Guide }) {
  return (
    <div className="grid gap-4">
      {guide.steps.length > 0 ? (
        <ol className="grid gap-3">
          {guide.steps.map((step, index) => (
            <li key={index} className="flex gap-3">
              <span className="numeral grid size-8 shrink-0 place-items-center rounded-full bg-blush text-lg text-rose-ink">
                {index + 1}
              </span>
              <span className="pt-1">{step}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-muted-foreground">No steps written yet. You can add your own in your plan.</p>
      )}
      {guide.cue ? (
        <p className="rounded-xl bg-lavender px-4 py-3 text-sm text-accent-foreground">
          <span className="block font-semibold">Feel it</span>
          {guide.cue}
        </p>
      ) : null}
      {guide.easier ? (
        <p className="rounded-xl bg-peach px-4 py-3 text-sm">
          <span className="block font-semibold text-peach-ink">On a softer day</span>
          {guide.easier}
        </p>
      ) : null}
    </div>
  );
}
