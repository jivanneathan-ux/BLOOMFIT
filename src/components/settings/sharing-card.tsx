"use client";

import { useOptimistic, useState } from "react";
import { Copy, HeartHandshake, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/confirm";
import { SwitchRow } from "@/components/ui/switch";
import { useAction } from "@/hooks/use-action";
import { disconnectPartner, inviteSupporter, setSharing } from "@/lib/actions/settings";
import type { Connection } from "@/lib/data/notes";
import { SHARE_INFO, SHARE_KEYS, type ShareKey } from "@/lib/sharing";

/** Who is connected, and exactly what they can see. The database enforces every switch. */
export function SharingCard({ connection }: { connection: Connection | null }) {
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const [shares, change] = useOptimistic(
    connection?.shares ?? ({} as Partial<Record<ShareKey, boolean>>),
    (current, [key, value]: [ShareKey, boolean]) => ({ ...current, [key]: value }),
  );
  const [code, setCode] = useState<string | null>(null);

  if (!connection) {
    return (
      <Card>
        <CardHeader
          title="Someone who loves you"
          description="They can send you little notes. They see nothing of yours unless you switch it on."
        />
        {code ? (
          <InviteCode code={code} />
        ) : (
          <Button
            variant="soft"
            pending={pending}
            onClick={() => run(() => inviteSupporter(), { onSuccess: setCode })}
          >
            <HeartHandshake aria-hidden /> Create an invitation
          </Button>
        )}
      </Card>
    );
  }

  const name = connection.partner_name;
  const disconnect = async () => {
    const sure = await confirm({
      title: `Disconnect from ${name}?`,
      description: "All sharing stops at once. The notes you already have stay in your letterbox.",
      confirmLabel: "Disconnect",
      danger: true,
    });
    if (sure) run(() => disconnectPartner(), { success: "Disconnected. Nothing is shared any more." });
  };

  return (
    <Card>
      <CardHeader
        title={`What ${name} can see`}
        description="Everything is off until you say otherwise. Your diary, photos and body measurements are never shared."
        className="mb-1"
      />
      <div className="divide-y divide-border">
        {SHARE_KEYS.map((key) => (
          <SwitchRow
            key={key}
            label={SHARE_INFO[key].label}
            description={SHARE_INFO[key].description}
            checked={shares[key] ?? false}
            onCheckedChange={(shared) =>
              run(() => {
                change([key, shared]);
                return setSharing(key, shared);
              })
            }
          />
        ))}
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="mt-2 -ml-3 h-auto min-h-10 max-w-full py-1.5 text-left whitespace-normal text-destructive"
        pending={pending}
        onClick={() => void disconnect()}
      >
        Disconnect from {name}
      </Button>
    </Card>
  );
}

function InviteCode({ code }: { code: string }) {
  const link = () => `${window.location.origin}/register?code=${encodeURIComponent(code)}`;
  const share = async () => {
    const data = { title: "BLOOMFIT", text: "I'd love you to join me on BLOOMFIT.", url: link() };
    try {
      if (navigator.share) return await navigator.share(data);
      await navigator.clipboard.writeText(data.url);
      toast.success("Link copied");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        toast.error("That didn't work here. Please copy the code instead.");
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Code copied");
    } catch {
      toast.error("Please select the code and copy it yourself.");
    }
  };
  return (
    <div className="rounded-2xl bg-lavender p-5 text-center text-accent-foreground">
      <p className="text-sm">Your invitation code</p>
      <p className="my-2 text-2xl font-semibold tracking-wider break-all select-all">{code}</p>
      <div className="flex justify-center gap-2">
        <Button size="sm" onClick={() => void share()}>
          <Share2 aria-hidden /> Send the link
        </Button>
        <Button size="sm" variant="outline" onClick={() => void copy()}>
          <Copy aria-hidden /> Copy
        </Button>
      </div>
      <p className="mt-3 text-[0.8125rem]">
        Works once, for seven days. It won&apos;t be shown again, but you can always make a new one.
      </p>
    </div>
  );
}
