"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, ImagePlus, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import { useAction } from "@/hooks/use-action";
import { uploadProgressPhoto } from "@/lib/actions/progress";
import type { IsoDate } from "@/lib/dates";
import { resizeImage, type ResizedImage } from "@/lib/resize-image";

export type Pose = "front" | "side" | "back" | "other";
export const POSES: { value: Pose; label: string }[] = [
  { value: "front", label: "Front" },
  { value: "side", label: "Side" },
  { value: "back", label: "Back" },
  { value: "other", label: "Other" },
];

export function PhotoForm({ today, onDone }: { today: IsoDate; onDone: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<(ResizedImage & { url: string }) | null>(null);
  const [reading, setReading] = useState(false);
  const [date, setDate] = useState(today);
  const [pose, setPose] = useState<Pose>("front");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const { run, pending } = useAction();

  useEffect(() => {
    const url = image?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [image?.url]);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setReading(true);
    try {
      const resized = await resizeImage(file, 1600);
      setImage({ ...resized, url: URL.createObjectURL(resized.blob) });
    } catch {
      setError("That photo couldn't be opened. Please try a JPEG or PNG.");
    } finally {
      setReading(false);
    }
  };

  return (
    <form
      className="grid gap-5"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (!image) {
          setError("Please choose a photo first.");
          return;
        }
        const form = new FormData();
        form.set("photo", new File([image.blob], "photo.jpg", { type: "image/jpeg" }));
        form.set("width", String(image.width));
        form.set("height", String(image.height));
        form.set("taken_on", date);
        form.set("pose", pose);
        form.set("note", note);
        run(() => uploadProgressPhoto(form), {
          success: "Photo saved, just for you",
          onSuccess: onDone,
          onError: (message) => {
            setError(message);
            return true;
          },
        });
      }}
    >
      <div>
        <input
          ref={input}
          id="progress-photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="peer sr-only"
          onChange={(event) => {
            void choose(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
        <label
          htmlFor="progress-photo"
          className="relative mx-auto grid aspect-3/4 w-52 cursor-pointer place-items-center overflow-hidden rounded-3xl border-2 border-dashed border-input bg-muted text-center peer-focus-visible:ring-4 peer-focus-visible:ring-ring/35"
        >
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={image.url}
              alt="Your chosen photo"
              className="absolute inset-0 size-full object-cover"
            />
          ) : reading ? (
            <Loader2 className="size-7 animate-spin text-rose-ink" aria-label="Opening your photo" />
          ) : (
            <span className="grid justify-items-center gap-2 p-4 text-sm font-semibold">
              <Camera className="size-7 text-rose-ink" strokeWidth={1.7} aria-hidden />
              Take or choose a photo
            </span>
          )}
        </label>
        {image ? (
          <Button
            variant="ghost"
            size="sm"
            className="mx-auto mt-2 flex"
            onClick={() => input.current?.click()}
          >
            <ImagePlus aria-hidden /> Choose another
          </Button>
        ) : null}
      </div>
      <Segmented label="Pose" value={pose} onChange={setPose} options={POSES} />
      <Field label="Day">
        <Input type="date" value={date} max={today} onChange={(event) => setDate(event.target.value)} />
      </Field>
      <Field label="Note" optional>
        <Input
          value={note}
          maxLength={500}
          placeholder="Morning light, same leggings"
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" size="lg" pending={pending} disabled={reading}>
        Save photo
      </Button>
      <p className="-mt-2 text-center text-[0.8125rem] text-muted-foreground">
        Private to your account. The location inside the photo is removed first.
      </p>
    </form>
  );
}
