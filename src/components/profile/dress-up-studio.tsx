"use client";

import { useEffect, useRef, useState } from "react";
import { Ban, Check, Crown, Glasses, RotateCcw, Shirt, Shuffle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Panda3D } from "@/components/shared/panda-3d";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { savePandaLook } from "@/lib/actions/panda";
import {
  DEFAULT_PANDA_LOOK,
  GLASSES_OPTIONS,
  HAT_OPTIONS,
  OUTFIT_OPTIONS,
  PROP_OPTIONS,
  randomPandaLook,
  type LookOption,
  type PandaLook,
} from "@/lib/panda-look";
import { cn } from "@/lib/utils";

type Category = "hats" | "glasses" | "outfits" | "extras";

const CATEGORIES: { key: Category; label: string; icon: typeof Crown }[] = [
  { key: "hats", label: "Hats", icon: Crown },
  { key: "glasses", label: "Glasses", icon: Glasses },
  { key: "outfits", label: "Outfits", icon: Shirt },
  { key: "extras", label: "Extras", icon: Sparkles },
];

const labelOf = <T extends string >(options: LookOption<T>[], key: T) =>
  options.find((option) => option.key === key)?.label ?? key;

/**
 * Her dressing room: try hats, glasses, outfits and treasures on Pinky and
 * she wears the pick everywhere. Every tap saves straight away.
 */
export function DressUpStudio({ initialLook }: { initialLook: PandaLook }) {
  const [look, setLook] = useState(initialLook);
  const [category, setCategory] = useState<Category>("hats");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const savedTimer = useRef<number | undefined>(undefined);
  const saveRequest = useRef(0);

  useEffect(() => () => window.clearTimeout(savedTimer.current), []);

  const choose = (next: PandaLook) => {
    const previous = look;
    const request = ++saveRequest.current;
    setLook(next);
    setSaving(true);
    void savePandaLook(next).then((result) => {
      if (saveRequest.current !== request) return;
      setSaving(false);
      if (result.ok) {
        setSaved(true);
        window.clearTimeout(savedTimer.current);
        savedTimer.current = window.setTimeout(() => setSaved(false), 1800);
      } else {
        setLook(previous);
        toast.error(result.message);
      }
    });
  };

  const outfitLine = [
    look.hat !== "none" ? labelOf(HAT_OPTIONS, look.hat) : null,
    look.glasses !== "none" ? labelOf(GLASSES_OPTIONS, look.glasses) : null,
    labelOf(OUTFIT_OPTIONS, look.outfit),
    look.prop !== "none" ? labelOf(PROP_OPTIONS, look.prop) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section id="dress-pinky" className="scroll-mt-24">
      <Card className="overflow-hidden">
        <CardHeader title="Dress up Pinky" description="Hats, glasses, outfits and little treasures. She wears your pick everywhere." />
        <div className="rounded-3xl bg-linear-to-b from-hero-from via-hero-via to-card px-4 pt-2 pb-1">
          <Panda3D
            mood="cheer"
            look={look}
            hint="Tap her · drag to turn her"
            className="mx-auto h-[22rem] w-64"
          />
        </div>
        <p className="mt-3 text-center text-sm text-muted-foreground" aria-live="polite">
          {outfitLine}
        </p>

        <div className="mt-4 flex gap-1 rounded-full bg-muted p-1" role="group" aria-label="Dress-up categories">
          {CATEGORIES.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              aria-label={label}
              aria-pressed={category === key}
              onClick={() => setCategory(key)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-full px-2 py-2 text-sm font-semibold outline-none transition-colors focus-visible:ring-4 focus-visible:ring-ring/35",
                category === key ? "bg-card text-foreground shadow-card" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="mt-3">
          {category === "hats" ? (
            <OptionGrid options={HAT_OPTIONS} selected={look.hat} onPick={(hat) => choose({ ...look, hat })} />
          ) : category === "glasses" ? (
            <OptionGrid options={GLASSES_OPTIONS} selected={look.glasses} onPick={(glasses) => choose({ ...look, glasses })} />
          ) : category === "outfits" ? (
            <OptionGrid options={OUTFIT_OPTIONS} selected={look.outfit} onPick={(outfit) => choose({ ...look, outfit })} />
          ) : (
            <OptionGrid options={PROP_OPTIONS} selected={look.prop} onPick={(prop) => choose({ ...look, prop })} />
          )}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Button type="button" variant="soft" onClick={() => choose(randomPandaLook())}>
            <Shuffle aria-hidden /> Surprise me
          </Button>
          <Button type="button" variant="ghost" onClick={() => choose(DEFAULT_PANDA_LOOK)}>
            <RotateCcw aria-hidden /> Back to her bow
          </Button>
          <span className="ml-auto text-xs text-muted-foreground" aria-live="polite">
            {saving ? "Saving…" : saved ? "Saved ✓" : null}
          </span>
        </div>
      </Card>
    </section>
  );
}


function OptionGrid<T extends string>({
  options,
  selected,
  onPick,
}: {
  options: LookOption<T>[];
  selected: T;
  onPick: (key: T) => void;
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {options.map((option) => {
        const isSelected = option.key === selected;
        return (
          <button
            key={option.key}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onPick(option.key)}
            className={cn(
              "relative flex flex-col items-center gap-1.5 rounded-2xl border p-3 outline-none transition-colors focus-visible:ring-4 focus-visible:ring-ring/35",
              isSelected ? "border-rose-ink bg-blush" : "border-border bg-card hover:bg-muted",
            )}
          >
            {isSelected ? (
              <span
                aria-hidden
                className="absolute top-1.5 right-1.5 grid size-4.5 place-items-center rounded-full bg-rose-ink text-white"
              >
                <Check className="size-3" strokeWidth={3} />
              </span>
            ) : null}
            <span
              aria-hidden
              className="grid size-9 place-items-center rounded-full border border-border"
              style={option.swatch ? { backgroundColor: option.swatch } : undefined}
            >
              {!option.swatch ? <Ban className="size-4 text-muted-foreground" /> : null}
            </span>
            <span className="text-center text-[0.75rem] leading-tight font-medium">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
