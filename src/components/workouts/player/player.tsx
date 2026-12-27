"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { BellOff, BellRing, ChevronLeft, CloudOff, MoreHorizontal, Trash2, X } from "lucide-react";
import { Pinky } from "@/components/illustrations/pinky";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { ProgressBar } from "@/components/ui/progress";
import { Sheet } from "@/components/ui/sheet";
import {
  ExerciseGuideText,
  GoingHeavier,
  SwapSection,
  type Guide,
} from "@/components/workouts/exercise-guide";
import { useAction } from "@/hooks/use-action";
import { useCountdown, useNow } from "@/hooks/use-countdown";
import { useWakeLock } from "@/hooks/use-wake-lock";
import {
  deleteWorkout,
  finishWorkout,
  getSessionCheers,
  logSet,
  removeSet,
  swapExercise,
  type FinishedWorkout,
} from "@/lib/actions/workouts";
import { buzz, chime, prepareChime } from "@/lib/chime";
import type { LastTime, WorkoutSession } from "@/lib/data/workouts";
import {
  buildSets,
  carryWeight,
  countSets,
  doneInputs,
  holdLength,
  holdSteps,
  isExerciseDone,
  missingFrom,
  nextOpenExercise,
  restoreSets,
  sessionMinutes,
  startingSet,
  toSetInput,
  typed,
  type HoldStep,
  type SetDraft,
} from "@/lib/session";
import { estimateMinutes, formatClock, suggestProgression, topEndStreak, usesReps } from "@/lib/workouts";
import type { PandaLook } from "@/lib/panda-look";
import { plainName, plural } from "@/lib/utils";
import { ExerciseCard, type SetProblem } from "./exercise-card";
import { FinishSheet, type FinishAnswers } from "./finish-sheet";
import { clearSessions, readSession, readSound, writeSession, writeSound, type Rest } from "./storage";
import { HoldBar, RestBar } from "./timer-bar";

interface Hold {
  position: number;
  index: number;
  startedAt: number;
  steps: HoldStep[];
}

/** Only read when something is tapped or a timer ends, never while rendering. */
const clock = () => Date.now();

const replaceSet = (drafts: SetDraft[][], position: number, index: number, values: Partial<SetDraft>) =>
  drafts.map((sets, at) =>
    at === position ? sets.map((set, row) => (row === index ? { ...set, ...values } : set)) : sets,
  );

export function Player({
  session,
  last,
  guides,
  swaps,
  onFinished,
  look,
}: {
  look?: PandaLook;
  session: WorkoutSession;
  last: Record<string, LastTime>;
  guides: Record<string, Guide>;
  swaps: Record<string, { key: string; name: string; equipment: string }[]>;
  onFinished: (result: FinishedWorkout) => void;
}) {
  const { exercises } = session;
  const router = useRouter();
  const confirm = useConfirm();
  const finishing = useAction();
  const swapping = useAction();
  const discarding = useAction();

  const suggestions = useMemo(
    () =>
      exercises.map((exercise) => {
        const previous = last[exercise.key];
        const recent = previous?.recent_sessions.map((sets) => ({ sets })) ?? [];
        return suggestProgression(
          exercise,
          previous?.sets ?? [],
          session.readiness,
          topEndStreak(recent, exercise),
        );
      }),
    [exercises, last, session.readiness],
  );
  const [drafts, setDrafts] = useState<SetDraft[][]>(() => {
    const phone = readSession(session.id);
    return exercises.map((exercise, position) =>
      restoreSets(
        buildSets(
          exercise,
          suggestions[position],
          last[exercise.key]?.sets ?? [],
          session.sets.filter((set) => set.exercise_position === position),
        ),
        phone?.drafts[position],
      ),
    );
  });
  const [exerciseNotes, setExerciseNotes] = useState<string[]>(() => {
    const phone = readSession(session.id)?.notes ?? {};
    return exercises.map((exercise, position) => {
      const key = String(position);
      // What she typed on this phone wins, then anything already saved, then
      // last time's reminder carried forward for her to update or clear.
      if (Object.hasOwn(phone, key)) return phone[key] ?? "";
      return session.exercise_notes[key] ?? last[exercise.key]?.note ?? "";
    });
  });
  const [open, setOpen] = useState<number | null>(() => nextOpenExercise(drafts, -1));
  const [rest, setRest] = useState<Rest | null>(() => readSession(session.id)?.rest ?? null);
  const [hold, setHold] = useState<Hold | null>(null);
  const [problem, setProblem] = useState<SetProblem | null>(null);
  const [guide, setGuide] = useState<{ position: number; open: boolean }>({ position: 0, open: false });
  const [finishOpen, setFinishOpen] = useState(false);
  const [cheer, setCheer] = useState<{ from: string; text: string; count: number } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sound, setSound] = useState(readSound);
  const now = useNow(true);
  useWakeLock(true);

  const counts = countSets(drafts);
  const allDone = counts.done === counts.total;
  const elapsed = Math.max(0, (now - Date.parse(session.started_at)) / 1000);

  useEffect(
    () =>
      writeSession(session.id, {
        drafts,
        rest,
        notes: Object.fromEntries(exerciseNotes.map((note, position) => [position, note])),
      }),
    [session.id, drafts, rest, exerciseNotes],
  );

  /* Cheers from afar arrive beside Pinky while she trains. Polling (not a socket)
     keeps this gentle on battery and signal; seen notes are never shown twice. */
  const cheerSeen = useRef<Set<string>>(new Set());
  const cheerCursor = useRef(session.started_at);
  const cheerTimer = useRef<number | null>(null);
  useEffect(() => {
    let alive = true;
    const poll = async () => {
      try {
        const result = await getSessionCheers(session.id, cheerCursor.current);
        if (!alive || !result.ok) return;
        cheerCursor.current = new Date().toISOString();
        const fresh = result.data.filter((item) => !cheerSeen.current.has(item.id));
        if (fresh.length === 0) return;
        fresh.forEach((item) => cheerSeen.current.add(item.id));
        const latest = fresh[fresh.length - 1];
        setCheer({ from: latest.sender_name, text: latest.body, count: fresh.length });
        buzz([70, 60, 90]);
        if (cheerTimer.current) window.clearTimeout(cheerTimer.current);
        cheerTimer.current = window.setTimeout(() => setCheer(null), 14000);
      } catch {
        // No signal right now: the cheer waits and arrives when signal returns.
      }
    };
    void poll();
    const timer = window.setInterval(() => {
      if (!document.hidden) void poll();
    }, 15000);
    return () => {
      alive = false;
      window.clearInterval(timer);
      if (cheerTimer.current) window.clearTimeout(cheerTimer.current);
    };
  }, [session.id]);

  /* Saving happens in the background. A set that could not be sent stays on the phone. */
  const [noSignal, setNoSignal] = useState(false);
  const save = useCallback(
    async (position: number, index: number, set: SetDraft) => {
      const slow = window.setTimeout(() => setNoSignal(true), 5000);
      try {
        const result = await logSet(session.id, toSetInput(exercises[position], position, index, set));
        setNoSignal(!result.ok && result.temporary === true);
        if (result.ok) setDrafts((current) => replaceSet(current, position, index, { saved: true }));
        else if (!result.temporary) {
          toast.error(result.message);
          router.refresh();
        }
      } catch {
        setNoSignal(true);
      } finally {
        window.clearTimeout(slow);
      }
    },
    [exercises, router, session.id],
  );
  const latest = useRef(drafts);
  useEffect(() => {
    latest.current = drafts;
  });
  useEffect(() => {
    const sendWaiting = () => {
      latest.current.forEach((sets, position) =>
        sets.forEach((set, index) => {
          if (set.done && !set.saved) void save(position, index, set);
        }),
      );
    };
    sendWaiting();
    window.addEventListener("online", sendWaiting);
    // Phones do not always notice that the signal is back.
    const again = noSignal ? window.setInterval(sendWaiting, 15000) : undefined;
    return () => {
      window.removeEventListener("online", sendWaiting);
      window.clearInterval(again);
    };
  }, [save, noSignal]);

  const show = (position: number) => {
    setOpen(position);
    window.setTimeout(() => {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document
        .getElementById(`exercise-${position}`)
        ?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
    }, 420);
  };

  const complete = (position: number, index: number, values: Partial<SetDraft> = {}) => {
    const exercise = exercises[position];
    const set: SetDraft = { ...drafts[position][index], ...values, done: true, saved: false };
    const next = replaceSet(drafts, position, index, set).map((sets, at) =>
      at === position ? carryWeight(sets, index) : sets,
    );
    setDrafts(next);
    setProblem(null);
    setHold(null);
    buzz();
    void save(position, index, set);

    const finished = isExerciseDone(next[position]);
    const target = finished ? nextOpenExercise(next, position) : position;
    if (target === null) {
      setRest(null);
      return;
    }
    if (exercise.rest_seconds > 0) {
      const following = next[target].findIndex((row) => !row.done) + 1;
      setRest({
        endsAt: clock() + exercise.rest_seconds * 1000,
        seconds: exercise.rest_seconds,
        position,
        index,
        next: finished
          ? `Next: ${exercises[target].name}`
          : `Then set ${following} of ${next[target].length}`,
      });
    } else setRest(null);
    if (finished) show(target);
  };

  const toggle = (position: number, index: number) => {
    const set = drafts[position][index];
    prepareChime();
    if (set.done) {
      setDrafts((current) => replaceSet(current, position, index, { done: false, saved: false, rir: null }));
      setRest(null);
      void removeSet(session.id, position, index + 1).catch(() => {
        // Finishing the workout clears it if this did not get through.
      });
      return;
    }
    const missing = missingFrom(exercises[position], set);
    if (missing) setProblem({ position, index, missing });
    else complete(position, index);
  };

  const commit = (position: number, index: number) => {
    const set = drafts[position][index];
    const missing = missingFrom(exercises[position], set);
    if (missing) {
      setProblem({ position, index, missing });
      return;
    }
    setProblem(null);
    setDrafts((current) => replaceSet(current, position, index, { saved: false }));
    void save(position, index, set);
  };

  const restLeft = useCountdown(rest?.endsAt ?? null, (onTime) => {
    setRest(null);
    if (!onTime) return;
    if (sound) chime();
    buzz([60, 80, 60]);
  });

  const holdSeconds = hold ? holdLength(hold.steps) : 0;
  const holdLeft = useCountdown(hold ? hold.startedAt + holdSeconds * 1000 : null, () => {
    if (!hold) return;
    if (sound) chime();
    buzz([60, 80, 60]);
    complete(hold.position, hold.index);
  });

  const startHold = (position: number, index: number) => {
    prepareChime();
    if (hold?.position === position && hold.index === index) {
      stopHold();
      return;
    }
    const missing = missingFrom(exercises[position], drafts[position][index]);
    if (missing) {
      setProblem({ position, index, missing });
      return;
    }
    setProblem(null);
    setRest(null);
    setHold({
      position,
      index,
      startedAt: clock(),
      steps: holdSteps(exercises[position], Math.round(typed(drafts[position][index].seconds))),
    });
  };
  /** Keeps the time she really did, so stopping early is still worth something. */
  const stopHold = () => {
    if (!hold) return;
    const passed = (clock() - hold.startedAt) / 1000 - (hold.steps[0].work ? 0 : hold.steps[0].seconds);
    const work = hold.steps.find((step) => step.work)?.seconds ?? 0;
    const seconds = Math.floor(Math.min(passed, work));
    if (seconds >= 5)
      setDrafts((current) => replaceSet(current, hold.position, hold.index, { seconds: String(seconds) }));
    setHold(null);
  };

  const finish = ({ minutes, energy, note }: FinishAnswers) => {
    const time = Number(minutes.trim().replace(",", "."));
    finishing.run(
      () =>
        finishWorkout(session.id, {
          sets: doneInputs(exercises, drafts),
          exercise_notes: Object.fromEntries(exerciseNotes.map((note, position) => [String(position), note])),
          duration_seconds: Number.isFinite(time) ? Math.round(time * 60) : minutes,
          energy,
          note,
        }),
      {
        onSuccess: (result) => {
          clearSessions(session.id);
          setFinishOpen(false);
          onFinished(result);
        },
        onError: (_, fields) => {
          setErrors(fields ?? {});
          return Boolean(fields?.duration_seconds || fields?.note);
        },
      },
    );
  };

  const discard = async () => {
    const sure =
      counts.done === 0 ||
      (await confirm({
        title: "Discard this workout?",
        description: `${counts.done === 1 ? "The set" : `The ${counts.done} sets`} you ticked will be removed. Your plan stays as it is.`,
        confirmLabel: "Discard",
        cancelLabel: "Keep going",
        danger: true,
      }));
    if (!sure) return;
    clearSessions(session.id);
    discarding.run(() => deleteWorkout(session.id, "session"));
  };

  const bar = hold ? "hold" : rest ? "rest" : allDone ? "done" : null;
  const resting = rest ? drafts[rest.position]?.[rest.index] : undefined;

  return (
    <>
      <header className="sticky top-0 z-30 -mx-4 bg-background/92 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-1">
          <Button asChild variant="ghost" size="icon" className="-ml-2.5">
            <Link href="/workouts" aria-label="Leave for now. Your sets stay saved.">
              <ChevronLeft className="size-6" aria-hidden />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-[1.45rem] leading-tight">{session.title}</h1>
            <p className="text-[0.8125rem] text-muted-foreground tabular-nums">
              {elapsed < 36000 ? <span role="timer">{formatClock(elapsed)}</span> : "Still open"},{" "}
              {counts.done} of {counts.total} sets
            </p>
          </div>
          <Menu>
            <MenuTrigger asChild>
              <Button variant="ghost" size="icon" className="-mr-2" aria-label="Workout options">
                <MoreHorizontal className="size-5" aria-hidden />
              </Button>
            </MenuTrigger>
            <MenuContent>
              <MenuItem
                onSelect={() => {
                  writeSound(!sound);
                  setSound(!sound);
                }}
              >
                {sound ? <BellOff aria-hidden /> : <BellRing aria-hidden />}{" "}
                {sound ? "Turn chime off" : "Turn chime on"}
              </MenuItem>
              <MenuItem danger onSelect={() => void discard()}>
                <Trash2 aria-hidden /> Discard workout
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>
        <ProgressBar value={counts.done} max={counts.total} label="Sets done" className="mt-2 h-2" />
        <AnimatePresence>
          {cheer ? (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              role="status"
              className="mt-3 flex items-center gap-3 rounded-2xl bg-linear-to-r from-blush to-lavender p-2.5 pr-2 shadow-card"
            >
              <Pinky variant="cheer" sizes="80px" className="aspect-[2/3] h-16 rounded-xl" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">
                  {plainName(cheer.from)} is here
                  {cheer.count > 1 ? ` · ${cheer.count} cheers` : ""}
                </p>
                <p className="line-clamp-2 text-sm text-foreground/80">{cheer.text}</p>
              </div>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label="Dismiss cheer"
                onClick={() => setCheer(null)}
              >
                <X aria-hidden />
              </Button>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      {noSignal && counts.unsaved > 0 ? (
        <p
          role="status"
          className="mt-2 flex items-center gap-2.5 rounded-xl bg-peach px-4 py-2.5 text-[0.8125rem] font-medium text-peach-ink"
        >
          <CloudOff className="size-4 shrink-0" aria-hidden />
          {plural(counts.unsaved, "set")} safe on this phone, waiting for signal
        </p>
      ) : null}

      <div className="mt-3 grid gap-3">
        {exercises.map((exercise, position) => (
          <ExerciseCard
            key={position}
            look={look}
            exercise={exercise}
            position={position}
            sets={drafts[position]}
            suggestion={suggestions[position]}
            last={last[exercise.key]}
            note={exerciseNotes[position] ?? ""}
            open={open === position}
            problem={problem?.position === position ? problem : null}
            holdingIndex={hold?.position === position ? hold.index : null}
            onOpen={() => (open === position ? setOpen(null) : show(position))}
            onGuide={() => setGuide({ position, open: true })}
            onNoteChange={(value) =>
              setExerciseNotes((current) => current.map((note, at) => (at === position ? value : note)))
            }
            onChange={(index, values) => setDrafts((current) => replaceSet(current, position, index, values))}
            onCommit={(index) => commit(position, index)}
            onToggle={(index) => toggle(position, index)}
            onHold={(index) => startHold(position, index)}
            onAddSet={() =>
              setDrafts((current) =>
                current.map((sets, at) => {
                  if (at !== position) return sets;
                  const previous = sets.at(-1);
                  const fresh = startingSet(exercise, suggestions[position], undefined);
                  return [...sets, previous ? { ...previous, rir: null, done: false, saved: false } : fresh];
                }),
              )
            }
            onRemoveSet={() =>
              setDrafts((current) => current.map((sets, at) => (at === position ? sets.slice(0, -1) : sets)))
            }
          />
        ))}
      </div>

      <Button
        variant={allDone ? "primary" : "outline"}
        size="lg"
        className="mt-5 w-full"
        onClick={() => setFinishOpen(true)}
      >
        Finish workout
      </Button>
      <p className="mt-3 text-center text-[0.8125rem] text-muted-foreground">
        Stop whenever it feels right. Every set you ticked is kept.
      </p>

      <AnimatePresence>
        {bar ? (
          <motion.div
            className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            initial={{ y: "110%" }}
            animate={{ y: 0 }}
            exit={{ y: "110%" }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
          >
            <div className="mx-auto max-w-xl rounded-3xl border border-border bg-popover p-3.5 shadow-lift">
              {hold ? (
                <HoldBar
                  exercise={exercises[hold.position]}
                  steps={hold.steps}
                  elapsed={holdSeconds * 1000 - holdLeft}
                  sound={sound}
                  onStop={stopHold}
                />
              ) : rest ? (
                <RestBar
                  remaining={restLeft}
                  seconds={rest.seconds}
                  next={rest.next}
                  asksReserve={usesReps(exercises[rest.position].kind) && resting?.done === true}
                  reserve={resting?.rir ?? null}
                  onReserve={(rir) => {
                    const set = drafts[rest.position][rest.index];
                    setDrafts((current) =>
                      replaceSet(current, rest.position, rest.index, { rir, saved: false }),
                    );
                    void save(rest.position, rest.index, { ...set, rir });
                  }}
                  onMore={() => setRest({ ...rest, endsAt: rest.endsAt + 15000, seconds: rest.seconds + 15 })}
                  onSkip={() => setRest(null)}
                />
              ) : (
                <div className="flex items-center gap-3 pl-2">
                  <p className="min-w-0 flex-1 leading-snug font-semibold">That was everything. Beautiful!</p>
                  <Button onClick={() => setFinishOpen(true)}>Finish</Button>
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
      {bar ? <div className="h-36" aria-hidden /> : null}

      <Sheet
        open={guide.open}
        onOpenChange={(next) => setGuide({ ...guide, open: next })}
        title={exercises[guide.position].name}
      >
        <ExerciseGuideText
          guide={guides[exercises[guide.position].key] ?? { steps: [], cue: null, easier: null }}
        />
        <GoingHeavier kind={exercises[guide.position].kind} />
        <SwapSection
          options={swaps[exercises[guide.position].key] ?? []}
          pending={swapping.pending}
          onSwap={(newKey) =>
            swapping.run(() => swapExercise(session.id, guide.position, newKey), {
              success: (name) => `Now ${name}`,
              onSuccess: () => setGuide({ position: guide.position, open: false }),
            })
          }
        />
      </Sheet>
      <FinishSheet
        open={finishOpen}
        onOpenChange={setFinishOpen}
        done={counts.done}
        total={counts.total}
        minutes={sessionMinutes(session.started_at, now, estimateMinutes(exercises))}
        pending={finishing.pending}
        errors={errors}
        onFinish={finish}
        onDiscard={() => {
          setFinishOpen(false);
          void discard();
        }}
      />
    </>
  );
}
