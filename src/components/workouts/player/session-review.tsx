"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Armchair,
  ArrowRight,
  Check,
  ChevronLeft,
  GlassWater,
  ShowerHead,
  Trash2,
  Trophy,
  UtensilsCrossed,
} from "lucide-react";
import { HabitFlower } from "@/components/illustrations/flower";
import { Panda3D } from "@/components/shared/panda-3d";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/confirm";
import { Textarea } from "@/components/ui/field";
import { ExerciseFigure } from "@/components/workouts/exercise-figure";
import { useAction } from "@/hooks/use-action";
import {
  deleteWorkout,
  saveExerciseNote,
  setCareStepDone,
  saveSessionNote,
  type FinishedWorkout,
} from "@/lib/actions/workouts";
import { CARE_STEPS, CARE_STEP_INFO, careWhenLabel, type CareStep } from "@/lib/aftercare";
import type { CareReminder, WorkoutSession } from "@/lib/data/workouts";
import { formatDate } from "@/lib/dates";
import type { PandaLook } from "@/lib/panda-look";
import { describeSet, exerciseNoteFor, totalVolume } from "@/lib/workouts";
import { compactNumber, wholeNumber } from "@/lib/utils";
import { ENERGY_LABELS } from "./finish-sheet";

/** A finished session. Right after finishing it opens with a celebration. */
export function SessionReview({
  session,
  finished,
  care,
  careRecent,
  name,
  look,
}: {
  session: WorkoutSession;
  finished: FinishedWorkout | null;
  care: CareReminder[];
  careRecent: boolean;
  name: string;
  look?: PandaLook;
}) {
  const confirm = useConfirm();
  const { run, pending } = useAction();
  const minutes = Math.max(1, Math.round((session.duration_seconds ?? 0) / 60));
  const kinds = new Map(session.exercises.map((exercise, position) => [position, exercise.kind]));
  const volume = totalVolume(
    session.sets.map((set) => ({ ...set, kind: kinds.get(set.exercise_position) ?? "strength" })),
  );
  const facts = [
    { label: "minutes", value: wholeNumber(minutes) },
    { label: session.sets.length === 1 ? "set" : "sets", value: String(session.sets.length) },
    ...(volume > 0 ? [{ label: "kg lifted", value: wholeNumber(volume) }] : []),
  ];

  const remove = async () => {
    const sure = await confirm({
      title: "Delete this workout?",
      description: "Its sets leave your history and your personal bests. This cannot be undone.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (sure) run(() => deleteWorkout(session.id, "history"));
  };

  return (
    <>
      {finished ? (
        <header className="safe-top -mx-4 mb-5 bg-linear-to-b from-hero-from via-hero-via to-hero-to px-4 pt-8 pb-2 text-center sm:-mx-6 sm:px-6">
          <Panda3D mood="dance" look={look} className="mx-auto h-60 w-52 -rotate-1" />
          <h1 className="mt-2 text-[2.6rem] leading-none">You did it, {name}!</h1>
          <p className="mx-auto mt-2 max-w-xs text-muted-foreground">
            {session.title} is done. Drink some water and be proud of yourself.
          </p>
        </header>
      ) : (
        <header className="safe-top mb-5">
          <Link
            href="/workouts/history"
            className="-ml-2 mb-1 inline-flex h-10 items-center gap-1 rounded-full pr-3 pl-1 text-sm font-semibold text-muted-foreground outline-none focus-visible:ring-4 focus-visible:ring-ring/35"
          >
            <ChevronLeft className="size-5" aria-hidden />
            History
          </Link>
          <h1 className="text-[2.35rem] leading-[1.05]">{session.title}</h1>
          <p className="mt-1.5 text-muted-foreground">{formatDate(session.performed_on, "full")}</p>
        </header>
      )}

      <dl className="mb-4 flex divide-x divide-border rounded-2xl border border-border/70 bg-card py-4 text-center shadow-card">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex flex-1 flex-col-reverse">
            <dt className="text-[0.8125rem] text-muted-foreground">{label}</dt>
            <dd className="numeral text-[2rem] leading-tight">{value}</dd>
          </div>
        ))}
      </dl>

      <AftercareCard session={session} finished={finished} care={care} careRecent={careRecent} />

      {finished && finished.records.length > 0 ? (
        <Card className="mb-4 bg-linear-to-br from-blush to-lavender">
          <h2 className="flex items-center gap-2.5 text-[1.45rem] leading-tight">
            <Trophy className="size-5 text-rose-ink" aria-hidden /> New personal{" "}
            {finished.records.length === 1 ? "best" : "bests"}
          </h2>
          <ul className="mt-2">
            {finished.records.map((record) => (
              <li key={record.name} className="flex items-baseline justify-between gap-3 py-1">
                <span>{record.name}</span>
                <span className="numeral text-2xl">{compactNumber(record.weight_kg)} kg</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <Card className="mb-4">
        <CardHeader
          title="What you did"
          description={session.energy ? ENERGY_LABELS[session.energy] : undefined}
          action={
            session.energy ? (
              <span className="flex pr-2" aria-hidden>
                {[1, 2, 3, 4, 5].map((value) => (
                  <HabitFlower key={value} done={value <= (session.energy ?? 0)} className="size-5" />
                ))}
              </span>
            ) : undefined
          }
        />
        <ul className="grid gap-3">
          {session.exercises.map((exercise, position) => {
            const sets = session.sets.filter((set) => set.exercise_position === position);
            if (sets.length === 0) return null;
            return (
              <li key={position}>
                <Link
                  href={`/workouts/exercises/${exercise.key}`}
                  className="-mx-1.5 flex items-center gap-3 rounded-xl p-1.5 transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
                >
                  <ExerciseFigure
                    exerciseKey={exercise.key}
                    name={exercise.name}
                    animate={false}
                    className="aspect-square size-14 shrink-0 rounded-xl"
                  />
                  <span className="min-w-0">
                    <span className="block leading-snug font-semibold">{exercise.name}</span>
                    <span className="block text-[0.8125rem] text-muted-foreground">
                      {sets.map((set) => describeSet(exercise.kind, set)).join(", ")}
                    </span>
                  </span>
                </Link>
                <ExerciseNoteEditor
                  sessionId={session.id}
                  position={position}
                  name={exercise.name}
                  saved={exerciseNoteFor(session.exercise_notes, position) ?? ""}
                />
              </li>
            );
          })}
        </ul>
      </Card>

      <SessionNote id={session.id} note={session.note ?? ""} />

      {finished ? (
        <Button asChild size="lg" className="mt-5 w-full">
          <Link href="/home">
            Back to your day <ArrowRight aria-hidden />
          </Link>
        </Button>
      ) : (
        <Button
          variant="ghost"
          className="mt-3 w-full text-destructive"
          onClick={() => void remove()}
          pending={pending}
        >
          <Trash2 aria-hidden /> Delete this workout
        </Button>
      )}
    </>
  );
}

const CARE_ICONS: Record<CareStep, typeof ShowerHead> = {
  shower: ShowerHead,
  eat: UtensilsCrossed,
  water: GlassWater,
  rest: Armchair,
};

/**
 * The boyfriend-to-do list after a workout: shower, eat, water, rest.
 * Appears the moment she finishes (and for a few hours after, so a reload
 * still finds it). Ticking a step saves it on her care reminders.
 */
function AftercareCard({
  session,
  finished,
  care,
  careRecent,
}: {
  session: WorkoutSession;
  finished: FinishedWorkout | null;
  care: CareReminder[];
  careRecent: boolean;
}) {
  const { run } = useAction();
  const steps: CareReminder[] =
    care.length > 0 ? care : finished ? CARE_STEPS.map((step) => ({ step, due_at: "", done_at: null })) : [];
  const [ticked, setTicked] = useState<Record<CareStep, boolean>>(
    () =>
      Object.fromEntries(steps.map((row) => [row.step, row.done_at !== null])) as Record<CareStep, boolean>,
  );
  if (steps.length === 0 || (!finished && !careRecent)) return null;

  const doneCount = CARE_STEPS.filter((step) => ticked[step]).length;
  const toggle = (step: CareStep) => {
    const next = !ticked[step];
    setTicked((current) => ({ ...current, [step]: next }));
    run(() => setCareStepDone(session.id, step, next), {
      onError: () => {
        setTicked((current) => ({ ...current, [step]: !next }));
      },
    });
  };

  return (
    <Card className="mb-4 bg-linear-to-b from-lavender to-card">
      <CardHeader
        title="Now look after yourself"
        description="A little sequence from him, via Pinky — roughly an hour, all in. Tick each one off as you go."
        className="mb-3"
      />
      <ul className="grid gap-2">
        {CARE_STEPS.map((step) => {
          const info = CARE_STEP_INFO[step];
          const Icon = CARE_ICONS[step];
          const on = ticked[step] === true;
          return (
            <li key={step} className="flex items-center gap-3 rounded-2xl bg-card/80 p-3">
              <span
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blush text-rose-ink"
                aria-hidden
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2 font-semibold">
                  <span className={on ? "text-muted-foreground line-through" : undefined}>{info.label}</span>
                  <span className="text-[0.8125rem] font-normal text-muted-foreground">
                    {careWhenLabel(step)}
                  </span>
                </span>
                <span className="block text-sm text-muted-foreground">{info.blurb}</span>
              </span>
              <button
                type="button"
                aria-pressed={on}
                aria-label={on ? `${info.label} done — tap to untick` : `Tick off ${info.label}`}
                onClick={() => toggle(step)}
                className={`flex size-11 shrink-0 items-center justify-center rounded-full border-2 transition-colors outline-none focus-visible:ring-4 focus-visible:ring-ring/35 ${
                  on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-transparent"
                }`}
              >
                <Check className="size-5" aria-hidden />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm font-medium" role="status">
        {doneCount === CARE_STEPS.length
          ? "All cared for. Shower, food, water, rest — that's exactly how it's done, beautiful. 🌷"
          : `${doneCount} of ${CARE_STEPS.length} done. Nicely does it.`}
      </p>
    </Card>
  );
}

function ExerciseNoteEditor({
  sessionId,
  position,
  name,
  saved,
}: {
  sessionId: string;
  position: number;
  name: string;
  saved: string;
}) {
  const [current, setCurrent] = useState(saved);
  const [note, setNote] = useState(saved);
  const [editing, setEditing] = useState(false);
  const { run, pending } = useAction();
  const changed = note.trim() !== current.trim();

  if (!editing) {
    return (
      <div className="mt-1 flex items-center gap-2 px-1.5">
        <p className="min-w-0 flex-1 text-sm text-muted-foreground italic">
          {current ? current : "No note for next time"}
        </p>
        <Button
          variant="ghost"
          size="sm"
          className="shrink-0"
          onClick={() => {
            setNote(current);
            setEditing(true);
          }}
        >
          {current ? "Edit" : "Add note"}
        </Button>
      </div>
    );
  }
  return (
    <div className="mt-1.5 px-1.5">
      <Textarea
        aria-label={`Note for ${name}`}
        value={note}
        maxLength={500}
        placeholder="Seat on 4. Felt strong on the last set."
        onChange={(event) => setNote(event.target.value)}
      />
      {changed ? (
        <div className="mt-2 flex gap-2">
          <Button
            variant="soft"
            size="sm"
            className="flex-1"
            pending={pending}
            onClick={() =>
              run(() => saveExerciseNote(sessionId, position, note), {
                success: "Note saved",
                onSuccess: () => {
                  setCurrent(note.trim());
                  setEditing(false);
                },
              })
            }
          >
            Save note
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setNote(current);
              setEditing(false);
            }}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <Button
          variant="ghost"
          size="sm"
          className="mt-2 w-full"
          onClick={() => {
            setNote(current);
            setEditing(false);
          }}
        >
          Cancel
        </Button>
      )}
    </div>
  );
}

function SessionNote({ id, note: saved }: { id: string; note: string }) {
  const [note, setNote] = useState(saved);
  const { run, pending } = useAction();
  const changed = note.trim() !== saved.trim();
  return (
    <Card>
      <CardHeader title="Your note" className="mb-3" />
      <Textarea
        aria-label="Your note about this workout"
        value={note}
        maxLength={1000}
        placeholder="Anything worth remembering for next time"
        onChange={(event) => setNote(event.target.value)}
      />
      {changed ? (
        <Button
          variant="soft"
          className="mt-3 w-full"
          pending={pending}
          onClick={() => run(() => saveSessionNote(id, note), { success: "Note saved" })}
        >
          Save note
        </Button>
      ) : null}
    </Card>
  );
}
