import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** Meals with a painted picture in /public/meals. */
const PAINTED = new Set([
  "almonds",
  "apple",
  "banana-milk",
  "brand-burger",
  "brand-crispy-chicken-burger",
  "brand-pitta",
  "brand-sub",
  "chicken-donburi",
  "chicken-rice",
  "chicken-rice-bowl",
  "chicken-sweet-potato",
  "chicken-wrap",
  "edamame",
  "egg-sandwich",
  "eggs-toast",
  "grilled-chicken-bowl",
  "grilled-fish-rice",
  "oatmeal-eggs",
  "protein-shake",
  "salmon-bowl",
  "salmon-vegetables",
  "soy-milk",
  "steamed-fish-tofu",
  "tandoori-bowl",
  "teriyaki-donburi",
  "tuna-sandwich",
  "yogurt-cup",
  "yogurt-oats",
]);

/* ---- A drawing for anything she adds herself, on a 200 by 200 canvas -- */

const Shadow = () => <ellipse cx="104" cy="172" rx="70" ry="12" fill="#f3c9ae" opacity="0.55" />;
const Plate = ({ children }: { children: ReactNode }) => (
  <>
    <Shadow />
    <ellipse cx="100" cy="108" rx="84" ry="62" fill="#e6a8b6" />
    <ellipse cx="100" cy="103" rx="84" ry="61" fill="#f1c0cb" />
    <ellipse cx="100" cy="103" rx="64" ry="45" fill="#f7d3db" />
    {children}
  </>
);

const VECTOR: Record<string, ReactNode> = {
  default: (
    <Plate>
      <g transform="translate(100 102)">
        {[0, 72, 144, 216, 288].map((angle) => (
          <path
            key={angle}
            d="M0 0C-11 -8 -15 -24 -6 -35C-3 -38 3 -38 6 -35C15 -24 11 -8 0 0Z"
            transform={`rotate(${angle})`}
            fill="#fff"
            opacity="0.8"
          />
        ))}
        <circle r="7" fill="#e9a57f" />
      </g>
    </Plate>
  ),
};

/** The picture for a food: painted when there is one, drawn otherwise. */
export function MealArt({
  imageKey,
  className,
  sizes = "96px",
  eager = false,
}: {
  imageKey: string | null;
  className?: string;
  sizes?: string;
  /** For large pictures at the top of a page, which should not wait for the lazy loader. */
  eager?: boolean;
}) {
  const base = cn("relative shrink-0 overflow-hidden rounded-lg bg-[#fff4ea]", className);
  if (imageKey && PAINTED.has(imageKey)) {
    return (
      <span className={cn("block", base)}>
        <Image
          src={`/meals/${imageKey}.webp`}
          alt=""
          fill
          sizes={sizes}
          loading={eager ? "eager" : "lazy"}
          className="object-cover"
        />
      </span>
    );
  }
  return (
    <span className={cn("block", base)}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 size-full p-[4%]" aria-hidden>
        {(imageKey && Object.hasOwn(VECTOR, imageKey) && VECTOR[imageKey]) || VECTOR.default}
      </svg>
    </span>
  );
}
