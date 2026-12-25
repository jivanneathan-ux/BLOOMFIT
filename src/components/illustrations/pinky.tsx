import Image from "next/image";
import { cn } from "@/lib/utils";

export type PinkyVariant = "face" | "main" | "food" | "gym" | "note" | "sleep" | "cheer";

const SRC: Record<PinkyVariant, string> = {
  face: "/mascot/pinky-face.webp",
  main: "/mascot/pinky-main.webp",
  food: "/mascot/pinky-food.webp",
  gym: "/mascot/pinky-gym.webp",
  note: "/mascot/pinky-note.webp",
  sleep: "/mascot/pinky-sleep.webp",
  cheer: "/mascot/pinky-cheer.webp",
};

/**
 * Pinky, her little panda companion: waving hello, holding a meal, ready for
 * the gym, carrying a love note, resting, or cheering her on. The full-body paintings are
 * portrait, so give the frame an aspect such as `aspect-[2/3]` alongside its
 * height; `face` is a square head crop for avatars.
 */
export function Pinky({
  variant = "main",
  className,
  sizes = "240px",
  eager = false,
  alt = "",
}: {
  variant?: PinkyVariant;
  className?: string;
  sizes?: string;
  /** For a picture near the top of the page. */
  eager?: boolean;
  /** Only when the picture itself carries meaning the nearby text does not. */
  alt?: string;
}) {
  return (
    <span
      className={cn(
        "relative inline-block shrink-0 overflow-hidden rounded-[1.75rem] bg-[#fff9f5] shadow-card",
        className,
      )}
    >
      <Image
        src={SRC[variant]}
        alt={alt}
        fill
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        className="object-cover object-center"
      />
    </span>
  );
}
