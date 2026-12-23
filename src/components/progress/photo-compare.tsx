"use client";

import { useState } from "react";
import { MoveHorizontal } from "lucide-react";
import { PrivateImage } from "@/components/shared/private-image";
import { Card, CardHeader } from "@/components/ui/card";
import { Field, Select } from "@/components/ui/field";
import { Segmented } from "@/components/ui/segmented";
import type { ProgressPhoto } from "@/lib/data/progress";
import { formatDate } from "@/lib/dates";
import { POSES } from "./photo-form";

const poseLabel = (photo: ProgressPhoto) => POSES.find((pose) => pose.value === photo.pose)?.label ?? "";
const describe = (photo: ProgressPhoto) =>
  `${formatDate(photo.taken_on, "long")}, ${poseLabel(photo).toLowerCase()}`;

/** Starts with the oldest and newest photo in the same pose, so the comparison is fair. */
function startingPair(photos: ProgressPhoto[]): [ProgressPhoto, ProgressPhoto] {
  const newest = photos[0];
  const samePose = photos.filter((photo) => photo.pose === newest.pose);
  return samePose.length > 1 ? [samePose[samePose.length - 1], newest] : [photos[photos.length - 1], newest];
}

/** Newest first. Needs at least two photos. */
export function PhotoCompare({ photos }: { photos: ProgressPhoto[] }) {
  const [firstId, setFirstId] = useState<string | null>(null);
  const [secondId, setSecondId] = useState<string | null>(null);
  const [view, setView] = useState<"slide" | "side">("slide");
  const [position, setPosition] = useState(50);
  const [defaultFirst, defaultSecond] = startingPair(photos);
  const first = photos.find((photo) => photo.id === firstId) ?? defaultFirst;
  const second = photos.find((photo) => photo.id === secondId) ?? defaultSecond;
  const options = photos.map((photo) => (
    <option key={photo.id} value={photo.id}>
      {formatDate(photo.taken_on, "shortYear")}, {poseLabel(photo).toLowerCase()}
    </option>
  ));

  return (
    <Card>
      <CardHeader title="Then and now" description="Same light and same pose show the most" />
      <div className="grid gap-3">
        <Field label="Then">
          <Select value={first.id} onChange={(event) => setFirstId(event.target.value)}>
            {options}
          </Select>
        </Field>
        <Field label="Now">
          <Select value={second.id} onChange={(event) => setSecondId(event.target.value)}>
            {options}
          </Select>
        </Field>
      </div>
      <Segmented
        label="How to compare"
        value={view}
        onChange={setView}
        options={[
          { value: "slide", label: "Slide" },
          { value: "side", label: "Side by side" },
        ]}
        className="mt-4"
      />
      {view === "side" ? (
        <div className="mt-4 grid grid-cols-2 gap-2">
          {[first, second].map((photo, index) => (
            <figure key={index}>
              <PrivateImage
                url={photo.url}
                alt={`${index === 0 ? "Then" : "Now"}, ${describe(photo)}`}
                className="aspect-3/4 w-full rounded-2xl"
              />
              <figcaption className="mt-1.5 text-center text-[0.8125rem] text-muted-foreground">
                {formatDate(photo.taken_on, "long")}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="relative mt-4 aspect-3/4 w-full touch-pan-y overflow-hidden rounded-2xl select-none">
          <PrivateImage
            url={second.url}
            alt={`Now, ${describe(second)}`}
            className="absolute inset-0 size-full"
          />
          <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
            <PrivateImage
              url={first.url}
              alt={`Then, ${describe(first)}`}
              className="absolute inset-0 size-full"
            />
          </div>
          <span
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-lift"
            style={{ left: `${position}%` }}
            aria-hidden
          >
            <span className="absolute top-1/2 left-1/2 grid size-11 -translate-1/2 place-items-center rounded-full bg-white text-[#59384a] shadow-lift">
              <MoveHorizontal className="size-5" />
            </span>
          </span>
          <span
            className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-black/45 px-3 py-1 text-xs font-semibold text-white"
            aria-hidden
          >
            {formatDate(first.taken_on, "short")}
          </span>
          <span
            className="pointer-events-none absolute right-3 bottom-3 rounded-full bg-black/45 px-3 py-1 text-xs font-semibold text-white"
            aria-hidden
          >
            {formatDate(second.taken_on, "short")}
          </span>
          <input
            type="range"
            min={0}
            max={100}
            value={position}
            aria-label="Move between the two photos"
            onChange={(event) => setPosition(Number(event.target.value))}
            className="absolute inset-0 size-full cursor-ew-resize opacity-0"
          />
        </div>
      )}
    </Card>
  );
}
