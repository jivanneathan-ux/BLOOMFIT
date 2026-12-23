"use client";

import { useEffect, useState } from "react";
import { BellOff, BellRing, Share, SquarePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAction } from "@/hooks/use-action";
import { forgetDevice, registerDevice, sendTestNotification } from "@/lib/actions/settings";
import { currentSubscription, pushSupport, subscribe, type PushSupport } from "@/lib/push-client";

type Status = PushSupport | "checking" | "on";

/** Asks for permission only after a tap, and explains what is missing otherwise. */
export function PushPanel({
  publicKey,
  configured,
  devices,
}: {
  publicKey: string;
  configured: boolean;
  devices: string[];
}) {
  const [status, setStatus] = useState<Status>("checking");
  const [working, setWorking] = useState(false);
  const { run, pending } = useAction();

  useEffect(() => {
    let current = true;
    const support = pushSupport();
    currentSubscription()
      .catch(() => null)
      .then((subscription) => {
        if (current)
          setStatus(
            support === "ready" && subscription && devices.includes(subscription.endpoint) ? "on" : support,
          );
      });
    return () => {
      current = false;
    };
  }, [devices]);

  if (!configured) {
    return (
      <Panel icon={<BellOff className="size-5" aria-hidden />} title="Reminders show inside the app">
        Notifications on your phone aren&apos;t set up yet. Your choices below are saved, and you&apos;ll see
        them on your home page.
      </Panel>
    );
  }
  if (status === "checking") return <Skeleton className="h-24 rounded-2xl" />;
  if (status === "install") {
    return (
      <Panel
        icon={<SquarePlus className="size-5" aria-hidden />}
        title="Put BLOOMFIT on your home screen first"
      >
        iPhones only send notifications for apps on the home screen. In Safari, tap{" "}
        <Share className="mx-0.5 inline size-4 align-text-bottom" aria-hidden />
        <span className="font-semibold"> Share</span>, then{" "}
        <span className="font-semibold">Add to Home Screen</span>, and open BLOOMFIT from there.
      </Panel>
    );
  }
  if (status === "unsupported") {
    return (
      <Panel icon={<BellOff className="size-5" aria-hidden />} title="Reminders show inside the app">
        This browser can&apos;t receive notifications. You&apos;ll still see your reminders on your home page.
      </Panel>
    );
  }
  if (status === "blocked") {
    return (
      <Panel
        icon={<BellOff className="size-5" aria-hidden />}
        title="Notifications are switched off for BLOOMFIT"
      >
        You can allow them again in your phone or browser settings, under Notifications. Until then, reminders
        show on your home page.
      </Panel>
    );
  }

  const enable = async () => {
    setWorking(true);
    try {
      const subscription = await subscribe(publicKey);
      if (!subscription) {
        setStatus(pushSupport());
        return;
      }
      run(() => registerDevice(subscription.toJSON(), navigator.userAgent), {
        success: "Notifications are on",
        onSuccess: () => setStatus("on"),
      });
    } catch {
      toast.error("Your browser didn't allow that just now. Please try again.");
    } finally {
      setWorking(false);
    }
  };
  const disable = async () => {
    setWorking(true);
    const subscription = await currentSubscription().catch(() => null);
    if (subscription) {
      const { endpoint } = subscription;
      await subscription.unsubscribe().catch(() => false);
      run(() => forgetDevice(endpoint), {
        success: "Notifications are off on this phone",
        onSuccess: () => setStatus("ready"),
      });
    } else setStatus("ready");
    setWorking(false);
  };

  return status === "on" ? (
    <Panel icon={<BellRing className="size-5" aria-hidden />} title="Notifications are on">
      This phone will tell you when a reminder is due.
      <span className="mt-3 flex flex-wrap gap-2">
        <Button
          size="sm"
          pending={pending}
          onClick={() =>
            run(() => sendTestNotification(), { success: "Sent. It should appear in a moment." })
          }
        >
          Send a test
        </Button>
        <Button size="sm" variant="ghost" disabled={working || pending} onClick={() => void disable()}>
          Turn off
        </Button>
      </span>
    </Panel>
  ) : (
    <Panel icon={<BellRing className="size-5" aria-hidden />} title="Get reminders on this phone">
      Only the ones you switch on below. You can turn them off whenever you like.
      <span className="mt-3 block">
        <Button size="sm" pending={working || pending} onClick={() => void enable()}>
          Allow notifications
        </Button>
      </span>
    </Panel>
  );
}

function Panel({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3.5 rounded-2xl bg-lavender p-4 text-accent-foreground">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-lavender-ink">
        {icon}
      </span>
      <div className="min-w-0 text-sm">
        <p className="font-semibold">{title}</p>
        <div className="mt-0.5">{children}</div>
      </div>
    </div>
  );
}
