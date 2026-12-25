"use client";

import { Pinky } from "@/components/illustrations/pinky";
import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { markWelcomed } from "@/lib/actions/settings";

/** Shown once, on her first visit. */
export function WelcomeCard({ name }: { name: string }) {
  const { run, pending } = useAction();
  return (
    <section className="rounded-3xl bg-linear-to-br from-petal to-lavender p-6 shadow-card">
      <div className="flex items-center gap-5">
        <div className="min-w-0 flex-1">
          <h2 className="text-3xl leading-tight">Welcome to your garden, {name}</h2>
          <p className="mt-2 max-w-lg">
            Your meals, workouts and habits are already planted, and Pinky will keep you company. Change
            anything you like. Your diary, measurements and photos are private, and only you decide what is
            ever shared.
          </p>
          <Button className="mt-5" pending={pending} onClick={() => run(() => markWelcomed())}>
            Let&apos;s begin
          </Button>
        </div>
        <Pinky
          variant="main"
          eager
          sizes="128px"
          className="hidden h-36 aspect-[2/3] -rotate-2 rounded-3xl min-[360px]:block min-[480px]:h-44"
        />
      </div>
    </section>
  );
}
