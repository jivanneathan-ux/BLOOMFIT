"use client";

import { useEffect, useState } from "react";
import { BellOff, BellRing, Check, Share, SquarePlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAction } from "@/hooks/use-action";
import { forgetDevice, registerDevice, sendTestNotification } from "@/lib/actions/settings";
import {
  currentSubscription,
  isInstalled,
  pushSupport,
  subscribe,
  type PushSupport,
} from "@/lib/push-client";
import { cn } from "@/lib/utils";

type Status = PushSupport | "checking" | "on";

/** Remembering the test ticked its box keeps the checklist honest after a reload. */
const TESTED_KEY = "bloomfit-push-tested";

function readTested() {
  try {
    return window.localStorage.getItem(TESTED_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberTested() {
  try {
    window.localStorage.setItem(TESTED_KEY, "1");
  } catch {
    // Private mode may refuse; the tick simply will not stick.
  }
}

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
  const [installed, setInstalled] = useState(false);
  const [tested, setTested] = useState(false);
  const { run, pending } = useAction();

  useEffect(() => {
    let current = true;
    const support = pushSupport();
    currentSubscription()
      .catch(() => null)
      .then((subscription) => {
        if (current) {
          setInstalled(isInstalled());
          setTested(readTested());
          setStatus(
            support === "ready" && subscription && devices.includes(subscription.endpoint) ? "on" : support,
          );
        }
      });
    return () => {
      current = false;
    };
  }, [devices]);

  const steps = [
    { label: "Open BLOOMFIT from your Home Screen", done: installed || status !== "install" },
    { label: "Allow notifications on this phone", done: status === "on" },
    { label: "Send a test and see it arrive", done: tested },
  ];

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
        <SetupChecklist steps={steps} />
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
        <SetupChecklist steps={steps} />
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
      <SetupChecklist steps={steps} />
      This phone will tell you when a reminder is due.
      <span className="mt-3 flex flex-wrap gap-2">
        <Button
          size="sm"
          pending={pending}
          onClick={() =>
            run(() => sendTestNotification(), {
              success: "Sent. It should appear in a moment.",
              onSuccess: () => {
                setTested(true);
                rememberTested();
              },
            })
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
      <SetupChecklist steps={steps} />
      Only the ones you switch on below. You can turn them off whenever you like.
      <span className="mt-3 block">
        <Button size="sm" pending={working || pending} onClick={() => void enable()}>
          Allow notifications
        </Button>
      </span>
    </Panel>
  );
}

function SetupChecklist({ steps }: { steps: { label: string; done: boolean }[] }) {
  return (
    <ol className="mb-3 grid gap-1.5" aria-label="Phone setup checklist">
      {steps.map((step) => (
        <li key={step.label} className="flex items-center gap-2.5">
          <span
            aria-hidden
            className={cn(
              "grid size-5 shrink-0 place-items-center rounded-full",
              step.done ? "bg-rose text-white" : "border border-lavender-ink/30 text-transparent",
            )}
          >
            <Check className="size-3.5" strokeWidth={3} />
          </span>
          <span className={cn(step.done && "text-muted-foreground line-through decoration-rose/60")}>
            {step.label}
          </span>
        </li>
      ))}
    </ol>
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
