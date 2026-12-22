import {
  BookHeart,
  CalendarHeart,
  Droplets,
  Dumbbell,
  Flower2,
  Home,
  LineChart,
  Mail,
  Settings,
  Sparkles,
  User,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  note?: string;
}

/** The five tabs at the bottom of the phone. */
export const MAIN_NAV: NavItem[] = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/nutrition", label: "Nutrition", icon: BookHeart },
  { href: "/workouts", label: "Workouts", icon: Dumbbell },
  { href: "/progress", label: "Progress", icon: LineChart },
  { href: "/profile", label: "Profile", icon: User },
];

export const MORE_NAV: NavItem[] = [
  { href: "/meals", label: "Meal planner", icon: CalendarHeart, note: "Your week and budget" },
  { href: "/habits", label: "Habits", icon: Sparkles, note: "Small daily rituals" },
  { href: "/water", label: "Water", icon: Droplets, note: "Sips through the day" },
  { href: "/notes", label: "Little notes", icon: Mail, note: "From someone who loves you" },
  { href: "/garden", label: "Garden", icon: Flower2, note: "Your flower and badges" },
  { href: "/settings", label: "Settings", icon: Settings, note: "Reminders and privacy" },
];

export const isActive = (pathname: string | null, href: string) =>
  pathname !== null && (pathname === href || pathname.startsWith(`${href}/`));
