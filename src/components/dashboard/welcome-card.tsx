"use client";

import { Button } from "@/components/ui/button";
import { useAction } from "@/hooks/use-action";
import { markWelcomed } from "@/lib/actions/settings";

/** Shown once, on her first visit. */
export function WelcomeCard({ name }: { name: string }) {
  const { run, pending } = useAction();
  return (
    <section className="rounded-3xl bg-linear-to-br from-petal to-lavender p-6 shadow-card">
      <h2 className="text-3xl leading-tight">Welcome to your garden, {name}</h2>
      <p className="mt-2 max-w-lg">
        Your meals, workouts and habits are already planted. Change anything you like. Your diary, measurements and photos are
        private, and only you decide what is ever shared.
      </p>
      <Button className="mt-5" pending={pending} onClick={() => run(() => markWelcomed())}>
        Let&apos;s begin
      </Button>
    </section>
  );
}
