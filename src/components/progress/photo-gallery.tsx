"use client";

import { useState } from "react";
import { Lock, Plus, Trash2 } from "lucide-react";
import { GrowthFlower } from "@/components/illustrations/flower";
import { PrivateImage } from "@/components/shared/private-image";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/confirm";
import { EmptyState } from "@/components/ui/empty-state";
import { PillGroup } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { deleteProgressPhoto } from "@/lib/actions/progress";
import type { ProgressPhoto } from "@/lib/data/progress";
import { formatDate, type IsoDate } from "@/lib/dates";
import { PhotoCompare } from "./photo-compare";
import { POSES, PhotoForm, type Pose } from "./photo-form";

export function PhotoGallery({ photos, today }: { photos: ProgressPhoto[]; today: IsoDate }) {
  const [adding, setAdding] = useState({ open: false, run: 0 });
  const [viewing, setViewing] = useState<{ open: boolean; photo: ProgressPhoto | null }>({
    open: false,
    photo: null,
  });
  const [pose, setPose] = useState<Pose | "all">("all");
  const { run, pending } = useAction();
  const confirm = useConfirm();
  const used = POSES.filter(({ value }) => photos.some((photo) => photo.pose === value));
  const shown = photos.filter((photo) => pose === "all" || photo.pose === pose);
  // The list is refreshed while the sheet is open, so the link always comes from the list.
  const open = photos.find((photo) => photo.id === viewing.photo?.id) ?? viewing.photo;

  const remove = async (photo: ProgressPhoto) => {
    const sure = await confirm({
      title: "Delete this photo?",
      description: "The photo is removed from storage for good.",
      confirmLabel: "Delete photo",
      danger: true,
    });
    if (sure)
      run(() => deleteProgressPhoto(photo.id), {
        success: "Photo deleted",
        onSuccess: () => setViewing({ open: false, photo }),
      });
  };
  const add = () => setAdding((current) => ({ open: true, run: current.run + 1 }));

  return (
    <>
      {photos.length === 0 ? (
        <Card>
          <EmptyState
            art={<GrowthFlower stage="sprout" className="h-40" />}
            title="A photo only for you"
            action={
              <Button size="lg" onClick={add}>
                <Plus aria-hidden /> Add your first photo
              </Button>
            }
          >
            Photos often show what a scale can&apos;t. They stay in your private album and nobody else can
            open them.
          </EmptyState>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start lg:gap-5">
          <div className="order-2 lg:order-1">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-[0.8125rem] text-muted-foreground">
                <Lock className="size-3.5" aria-hidden /> Private to you
              </p>
              <Button onClick={add}>
                <Plus aria-hidden /> Add photo
              </Button>
            </div>
            {used.length > 1 ? (
              <PillGroup<Pose | "all">
                label="Pose"
                value={pose}
                onChange={setPose}
                options={[{ value: "all", label: "All" }, ...used]}
                className="mb-3"
              />
            ) : null}
            <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {shown.map((photo) => (
                <li key={photo.id}>
                  <button
                    type="button"
                    onClick={() => setViewing({ open: true, photo })}
                    className="block w-full overflow-hidden rounded-2xl border border-border/70 bg-card text-left shadow-card transition-transform duration-200 ease-petal outline-none focus-visible:ring-4 focus-visible:ring-ring/35 active:scale-[0.98]"
                  >
                    <PrivateImage url={photo.url} alt="" className="aspect-3/4 w-full" />
                    <span className="block px-3 py-2">
                      <span className="block text-sm font-semibold">
                        {formatDate(photo.taken_on, "short")}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {POSES.find((entry) => entry.value === photo.pose)?.label},{" "}
                        {photo.taken_on.slice(0, 4)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {photos.length > 1 ? (
            <div className="order-1 lg:order-2">
              <PhotoCompare photos={photos} />
            </div>
          ) : null}
        </div>
      )}

      <Sheet
        open={adding.open}
        onOpenChange={(value) => setAdding((current) => ({ ...current, open: value }))}
        title="Add a photo"
      >
        <PhotoForm
          key={adding.run}
          today={today}
          onDone={() => setAdding((current) => ({ ...current, open: false }))}
        />
      </Sheet>
      <Sheet
        open={viewing.open}
        onOpenChange={(value) => setViewing((current) => ({ ...current, open: value }))}
        title={open ? formatDate(open.taken_on, "long") : "Photo"}
      >
        {open ? (
          <div className="grid gap-4">
            <PrivateImage
              url={open.url}
              alt={`Progress photo from ${formatDate(open.taken_on, "long")}`}
              className="max-h-[62dvh] w-full rounded-2xl object-contain"
            />
            {open.note ? <p className="break-words">{open.note}</p> : null}
            <Button
              variant="ghost"
              className="text-destructive"
              pending={pending}
              onClick={() => void remove(open)}
            >
              <Trash2 aria-hidden /> Delete photo
            </Button>
          </div>
        ) : null}
      </Sheet>
    </>
  );
}
