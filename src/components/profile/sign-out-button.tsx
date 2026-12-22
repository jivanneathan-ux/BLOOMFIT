"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { clearSessions } from "@/components/workouts/player/storage";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/actions/auth";
import { forgetDevice } from "@/lib/actions/settings";
import { currentSubscription } from "@/lib/push-client";

export function SignOutButton({ className }: { className?: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="outline"
      size="lg"
      className={className}
      pending={pending}
      onClick={() =>
        startTransition(async () => {
          try {
            // This phone should not keep receiving her notifications.
            const subscription = await currentSubscription().catch(() => null);
            if (subscription) {
              await forgetDevice(subscription.endpoint);
              await subscription.unsubscribe().catch(() => false);
            }
            await signOut();
          } catch {
            toast.error("You're still signed in. Please check your connection and try again.");
            return;
          }
          clearSessions();
          // A full page load, so nothing private stays in this browser's memory.
          window.location.replace(new URL("/login", window.location.origin));
        })
      }
    >
      <LogOut aria-hidden /> Sign out
    </Button>
  );
}
