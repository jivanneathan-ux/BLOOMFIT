"use client";

import { useRef, useState } from "react";
import { Camera, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Avatar } from "@/components/shared/avatar";
import { Button } from "@/components/ui/button";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { useAction } from "@/hooks/use-action";
import { removeAvatar, uploadAvatar } from "@/lib/actions/progress";
import { resizeImage } from "@/lib/resize-image";

export function AvatarPicker({ name, url }: { name: string; url: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const { run, pending } = useAction();
  const busy = reading || pending;

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    try {
      const image = await resizeImage(file, 512, true);
      const form = new FormData();
      form.set("photo", new File([image.blob], "avatar.jpg", { type: "image/jpeg" }));
      run(() => uploadAvatar(form), { success: "What a lovely photo" });
    } catch {
      toast.error("That photo couldn't be opened. Please try a JPEG or PNG.");
    } finally {
      setReading(false);
    }
  };
  const openPicker = () => input.current?.click();
  const badge = (
    <span className="absolute -right-1 -bottom-1 grid size-9 place-items-center rounded-full bg-primary text-primary-foreground ring-3 ring-background">
      {busy ? (
        <Loader2 className="size-4 animate-spin" aria-hidden />
      ) : (
        <Camera className="size-4" aria-hidden />
      )}
    </span>
  );
  const trigger =
    "relative inline-block rounded-full outline-none focus-visible:ring-4 focus-visible:ring-ring/35";

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(event) => {
          void choose(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      {url ? (
        <Menu>
          <MenuTrigger className={trigger} disabled={busy} aria-label="Change your photo">
            <Avatar name={name} url={url} className="size-28 text-5xl" />
            {badge}
          </MenuTrigger>
          <MenuContent align="center">
            <MenuItem onSelect={openPicker}>
              <Camera aria-hidden /> Choose another photo
            </MenuItem>
            <MenuItem danger onSelect={() => run(() => removeAvatar(), { success: "Photo removed" })}>
              <Trash2 aria-hidden /> Remove photo
            </MenuItem>
          </MenuContent>
        </Menu>
      ) : (
        <Button
          variant="ghost"
          className={`${trigger} h-auto p-0 hover:bg-transparent`}
          disabled={busy}
          aria-label="Add your photo"
          onClick={openPicker}
        >
          <Avatar name={name} url={null} pinky className="size-28 text-5xl" />
          {badge}
        </Button>
      )}
    </>
  );
}
