import {
  Bath,
  BookOpen,
  Droplets,
  Dumbbell,
  Egg,
  Flower2,
  Footprints,
  Heart,
  Moon,
  PersonStanding,
  PhoneOff,
  Pill,
  Salad,
  Smile,
  Sparkles,
  Sun,
  type LucideIcon,
} from "lucide-react";
import type { HabitIcon as HabitIconName } from "@/lib/habits";

export const HABIT_ICON_MAP: Record<HabitIconName, { icon: LucideIcon; label: string }> = {
  flower: { icon: Flower2, label: "Flower" },
  egg: { icon: Egg, label: "Egg" },
  salad: { icon: Salad, label: "Salad" },
  droplets: { icon: Droplets, label: "Water drops" },
  dumbbell: { icon: Dumbbell, label: "Dumbbell" },
  footprints: { icon: Footprints, label: "Footprints" },
  moon: { icon: Moon, label: "Moon" },
  sparkles: { icon: Sparkles, label: "Sparkles" },
  stretch: { icon: PersonStanding, label: "Stretch" },
  book: { icon: BookOpen, label: "Book" },
  sun: { icon: Sun, label: "Sun" },
  heart: { icon: Heart, label: "Heart" },
  bath: { icon: Bath, label: "Bath" },
  pill: { icon: Pill, label: "Vitamin" },
  "phone-off": { icon: PhoneOff, label: "Phone off" },
  smile: { icon: Smile, label: "Smile" },
};

export function HabitIcon({ name, className }: { name: string; className?: string }) {
  const Icon = (HABIT_ICON_MAP[name as HabitIconName] ?? HABIT_ICON_MAP.flower).icon;
  return <Icon className={className} strokeWidth={1.8} aria-hidden />;
}
