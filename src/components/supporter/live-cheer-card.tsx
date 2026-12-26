"use client";

import { useEffect, useState } from "react";
import { Heart, Send } from "lucide-react";
import { Pinky } from "@/components/illustrations/pinky";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { useAction } from "@/hooks/use-action";
import { fetchLiveWorkout, sendNote } from "@/lib/actions/notes";
import type { LiveWorkout } from "@/lib/data/notes";
import { plural } from "@/lib/utils";

const PRESETS = ["I'm here with you", "One set at a time", "Proud of you", "You've got this"];

/**
 * Being there from the stands: when she shares live training, he can see the
 * workout is underway and send a cheer that appears beside Pinky in her player.
 * Without live sharing the card still sends — it lands in her notes, and pops
 * up in the player if she happens to be training.
 */
export function LiveCheerCard({ initialLive, name }: { initialLive: LiveWorkout | null; name: string }) {
  const [live, setLive] = useState<LiveWorkout | null>(initialLive);
  const [custom, setCustom] = useState("");
  const [sent, setSent] = useState(0);
  const { run, pending } = useAction();

  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        const result = await fetchLiveWorkout();
        if (alive && result.ok) setLive(result.data);
      } catch {
        // Offline or signed out: she keeps training, and the card keeps its last answer.
      }
    };
    const timer = window.setInterval(() => void check(), 20000);
    return () => {
      alive = false;
      window.clearInterval(timer);
    };
  }, []);

  const cheer = (body: string) => {
    const text = body.trim();
    if (!text || pending) return;
    run(() => sendNote({ kind: "workout_motivation", title: "", body: text }), {
      onSuccess: () => {
        setSent((count) => count + 1);
        setCustom("");
      },
    });
  };

  return (
    <Card className="bg-linear-to-b from-lavender to-card">
      <CardHeader
        title="Train with her from afar"
        description="A cheer sent now appears beside Pinky while she trains — no need to be in the room."
      />
      <div className="flex items-center gap-3 rounded-2xl bg-card/70 p-3">
        <Pinky variant="cheer" sizes="96px" className="h-20 aspect-[2/3]" />
        <div className="min-w-0 flex-1">
          {live ? (
            <>
              <p className="flex items-center gap-2 font-semibold">
                <span className="size-2 shrink-0 animate-pulse rounded-full bg-rose" aria-hidden />
                She&apos;s training right now
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {live.title}, about {plural(live.minutes, "minute")} in · {plural(live.sets_done, "set")} done
              </p>
            </>
          ) : (
            <>
              <p className="font-semibold">Not training right now</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                Or live training sharing is off. Either way, a cheer from you lands in her notes — and pops up
                beside Pinky if she is mid-workout.
              </p>
            </>
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            disabled={pending}
            onClick={() => cheer(preset)}
            className="rounded-full border border-border bg-card px-3 py-1.5 text-[0.8125rem] shadow-card transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35 disabled:opacity-55"
          >
            {preset}
          </button>
        ))}
      </div>
      <form
        className="mt-4 flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          cheer(custom);
        }}
      >
        <Field label={`A line just for ${name}`} className="flex-1">
          <Input
            value={custom}
            maxLength={140}
            placeholder="I'm right here. One more set."
            onChange={(event) => setCustom(event.target.value)}
          />
        </Field>
        <Button type="submit" className="h-12 shrink-0" pending={pending} disabled={!custom.trim()}>
          <Send aria-hidden /> Cheer
        </Button>
      </form>
      {sent > 0 ? (
        <p className="mt-3 flex items-center gap-1.5 text-sm font-medium text-rose-ink" role="status">
          <Heart className="size-4 shrink-0" aria-hidden />
          {sent === 1
            ? "Cheer sent — Pinky will bring it to her."
            : `${sent} cheers sent. She is not alone in there.`}
        </p>
      ) : null}
    </Card>
  );
}
