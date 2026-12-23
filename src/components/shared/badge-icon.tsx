import {
  Droplets,
  Dumbbell,
  Egg,
  Flower2,
  Heart,
  Moon,
  NotebookPen,
  Sparkles,
  Sun,
  Trophy,
} from "lucide-react";
import { badgeInfo, type BadgeInfo } from "@/lib/rewards";
import { cn } from "@/lib/utils";

const ICONS = {
  flower: Flower2,
  dumbbell: Dumbbell,
  droplets: Droplets,
  egg: Egg,
  notebook: NotebookPen,
  moon: Moon,
  sparkles: Sparkles,
  trophy: Trophy,
  sun: Sun,
  heart: Heart,
} satisfies Record<BadgeInfo["icon"], unknown>;

const TONES: Record<BadgeInfo["icon"], string> = {
  flower: "bg-blush text-rose-ink",
  dumbbell: "bg-petal text-rose-ink",
  droplets: "bg-lavender text-lavender-ink",
  egg: "bg-peach text-peach-ink",
  notebook: "bg-peach text-peach-ink",
  moon: "bg-lavender text-lavender-ink",
  sparkles: "bg-blush text-rose-ink",
  trophy: "bg-peach text-peach-ink",
  sun: "bg-peach text-peach-ink",
  heart: "bg-petal text-rose-ink",
};

/** A badge drawn as a small scalloped seal. */
export function BadgeIcon({ badgeKey, className }: { badgeKey: string; className?: string }) {
  const { icon } = badgeInfo(badgeKey);
  const Icon = ICONS[icon];
  return (
    <span
      className={cn("badge-seal grid size-14 shrink-0 place-items-center", TONES[icon], className)}
      aria-hidden
    >
      <Icon className="size-[42%]" strokeWidth={1.8} />
    </span>
  );
}
