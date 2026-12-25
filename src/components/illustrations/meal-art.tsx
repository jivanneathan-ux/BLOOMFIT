import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** Meals with a painted picture in /public/meals. */
const PAINTED = new Set([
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
  "egg-sandwich",
  "eggs-toast",
  "grilled-chicken-bowl",
  "grilled-fish-rice",
  "oatmeal-eggs",
  "salmon-bowl",
  "salmon-vegetables",
  "steamed-fish-tofu",
  "tandoori-bowl",
  "teriyaki-donburi",
  "tuna-sandwich",
  "yogurt-cup",
  "yogurt-oats",
]);

/* ---- Drawings for the rest, on a 200 by 200 canvas ---------------------- */

const Shadow = () => <ellipse cx="104" cy="172" rx="70" ry="12" fill="#f3c9ae" opacity="0.55" />;
const Bowl = ({ children }: { children: ReactNode }) => (
  <>
    <Shadow />
    <path d="M22 88C22 140 56 172 100 172S178 140 178 88Z" fill="#e6a8b6" />
    <path d="M30 104C36 138 62 164 98 166C64 158 44 136 38 104Z" fill="#fff" opacity="0.28" />
    <ellipse cx="100" cy="88" rx="78" ry="40" fill="#f1c0cb" />
    <ellipse cx="100" cy="89" rx="70" ry="34" fill="#fdf8f0" />
    {children}
    <path d="M22 88A78 40 0 0 0 178 88" fill="none" stroke="#f6d3db" strokeWidth="5" strokeLinecap="round" />
  </>
);
const Plate = ({ children }: { children: ReactNode }) => (
  <>
    <Shadow />
    <ellipse cx="100" cy="108" rx="84" ry="62" fill="#e6a8b6" />
    <ellipse cx="100" cy="103" rx="84" ry="61" fill="#f1c0cb" />
    <ellipse cx="100" cy="103" rx="64" ry="45" fill="#f7d3db" />
    {children}
  </>
);
const Glass = ({ liquid, foam, children }: { liquid: string; foam?: string; children?: ReactNode }) => (
  <>
    <ellipse cx="106" cy="172" rx="46" ry="9" fill="#f3c9ae" opacity="0.55" />
    <path
      d="M62 34H138L130 164C129 170 124 173 118 173H82C76 173 71 170 70 164Z"
      fill="#fff"
      opacity="0.72"
    />
    <path d="M65 64H135L129.500 162C129 167 125 169 119 169H81C75 169 71 167 70.500 162Z" fill={liquid} />
    <ellipse cx="100" cy="64" rx="35" ry="7" fill={foam ?? liquid} />
    <path
      d="M62 34H138L130 164C129 170 124 173 118 173H82C76 173 71 170 70 164Z"
      fill="none"
      stroke="#d9c4d8"
      strokeWidth="3"
    />
    <ellipse cx="100" cy="34" rx="38" ry="7.5" fill="none" stroke="#d9c4d8" strokeWidth="3" />
    <path d="M76 80 80 150" stroke="#fff" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" />
    {children}
  </>
);

const VECTOR: Record<string, ReactNode> = {
  "protein-shake": (
    <Glass liquid="#e9c7b4" foam="#f6e3d8">
      <path d="M118 10 108 66" stroke="#d88ead" strokeWidth="6" strokeLinecap="round" />
    </Glass>
  ),
  "soy-milk": (
    <Glass liquid="#fbf1de" foam="#fffaf0">
      {[
        [40, 158],
        [28, 166],
        [46, 170],
      ].map(([cx, cy]) => (
        <ellipse key={`${cx}`} cx={cx} cy={cy} rx="8" ry="6.500" fill="#e8cf9c" />
      ))}
    </Glass>
  ),
  apple: (
    <>
      <ellipse cx="104" cy="170" rx="52" ry="9" fill="#f3c9ae" opacity="0.55" />
      <path
        d="M100 66C78 48 40 58 40 104C40 146 70 172 88 170C96 169 104 169 112 170C130 172 160 146 160 104C160 58 122 48 100 66Z"
        fill="#e58b86"
      />
      <path
        d="M56 92C58 78 66 70 76 70"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.6"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M100 68C99 56 102 44 110 36"
        fill="none"
        stroke="#8a6250"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M106 50C116 32 136 30 148 38C140 54 122 60 106 50Z" fill="#9dbb8b" />
    </>
  ),
  almonds: (
    <>
      <ellipse cx="102" cy="164" rx="66" ry="10" fill="#f3c9ae" opacity="0.55" />
      {[
        [70, 128, -24],
        [106, 138, 12],
        [138, 122, 38],
        [88, 98, 20],
        [122, 92, -18],
        [104, 64, 4],
      ].map(([cx, cy, angle]) => (
        <g key={`${cx}`} transform={`translate(${cx} ${cy}) rotate(${angle})`}>
          <path d="M0 -26C16 -14 18 10 0 24C-18 10 -16 -14 0 -26Z" fill="#cf9b6b" />
          <path
            d="M-6 -10C-8 0 -7 8 -4 14M3 -14C5 -2 5 8 2 16"
            fill="none"
            stroke="#a87446"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      ))}
    </>
  ),
  edamame: (
    <Bowl>
      {[
        [70, 84, -20],
        [106, 78, 14],
        [132, 90, -34],
        [88, 102, 10],
        [120, 106, -8],
      ].map(([cx, cy, angle]) => (
        <g key={`${cx}`} transform={`translate(${cx} ${cy}) rotate(${angle})`}>
          <path d="M-26 0C-20 -11 -10 -7 0 -9S20 -11 27 0C20 11 10 7 0 9S-20 11 -26 0Z" fill="#8fb878" />
          {[-13, 1, 14].map((dx) => (
            <circle key={dx} cx={dx} r="5.4" fill="#acd193" />
          ))}
        </g>
      ))}
    </Bowl>
  ),
  /** Anything she adds herself. */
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
