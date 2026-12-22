import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

/** Meals with a painted picture in /public/meals. */
const PAINTED = new Set([
  "banana-milk",
  "chicken-rice",
  "egg-sandwich",
  "eggs-toast",
  "grilled-chicken-bowl",
  "oatmeal-eggs",
  "tandoori-bowl",
  "tuna-sandwich",
  "yogurt-oats",
]);

/* ---- Vector pieces, all centred on a 200 by 200 plate ------------------- */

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
const Rice = ({ x, y, r = 24 }: { x: number; y: number; r?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M${-r} 8C${-r} ${-r * 0.9} ${r} ${-r * 0.9} ${r} 8C${r * 0.7} 18 ${-r * 0.7} 18 ${-r} 8Z`} fill="#fffdf8" stroke="#eadfd0" strokeWidth="1.4" />
    {[-12, -4, 5, 12, -8, 1, 9].map((dx, index) => (
      <ellipse key={dx} cx={dx * (r / 24)} cy={index < 4 ? 4 : -5} rx="3.2" ry="1.5" fill="#efe4d4" transform={`rotate(${index * 31} ${dx} 0)`} />
    ))}
  </g>
);
const Slices = ({ x, y, color, edge, count = 4 }: { x: number; y: number; color: string; edge: string; count?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {Array.from({ length: count }, (_, index) => (
      <g key={index} transform={`translate(${index * 11} ${index * 2}) rotate(-14)`}>
        <rect x="-8" y="-15" width="15" height="31" rx="7" fill={color} stroke={edge} strokeWidth="2" />
        <path d="M-4 -6 3 -9M-4 1 3 -2M-4 8 3 5" stroke={edge} strokeWidth="1.7" strokeLinecap="round" opacity="0.7" />
      </g>
    ))}
  </g>
);
const Fillet = ({ x, y, color, line, angle = -10 }: { x: number; y: number; color: string; line: string; angle?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${angle})`}>
    <path d="M-34 4C-32 -12 -8 -17 12 -15C30 -13 38 -4 34 4C28 15 -26 17 -34 4Z" fill={color} />
    {[-22, -10, 2, 14, 25].map((dx) => (
      <path key={dx} d={`M${dx} -11C${dx + 5} -4 ${dx + 5} 4 ${dx} 10`} fill="none" stroke={line} strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
    ))}
  </g>
);
const Broccoli = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-3 0H3L5 13H-5Z" fill="#b9cf9a" />
    {[[-7, 0], [7, 0], [0, -5], [-4, -8], [5, -8]].map(([cx, cy]) => (
      <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="6.6" fill="#7ea36c" />
    ))}
  </g>
);
const Cucumber = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    {[0, 9, 18].map((dx) => (
      <g key={dx} transform={`translate(${dx} ${dx * 0.3})`}>
        <circle r="8.5" fill="#7fa56f" />
        <circle r="6.8" fill="#e3efcf" />
        <circle r="2.4" fill="#cfe2b2" />
      </g>
    ))}
  </g>
);
const Tomato = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r="7" fill="#e2786c" />
    <circle r="4.6" fill="#f2a193" />
  </g>
);
const Onion = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} fill="none" stroke="#86ad73" strokeWidth="2">
    {[[0, 0], [8, 4], [-7, 5], [3, 9]].map(([cx, cy]) => (
      <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="2.6" />
    ))}
  </g>
);
const Tofu = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 -8 14 -2V10L0 17-14 10V-2Z" fill="#f4ead9" />
    <path d="M0 -8 14 -2 0 5-14 -2Z" fill="#fffaf0" />
  </g>
);
const Glass = ({ liquid, foam, children }: { liquid: string; foam?: string; children?: ReactNode }) => (
  <>
    <ellipse cx="106" cy="172" rx="46" ry="9" fill="#f3c9ae" opacity="0.55" />
    <path d="M62 34H138L130 164C129 170 124 173 118 173H82C76 173 71 170 70 164Z" fill="#fff" opacity="0.72" />
    <path d="M65 64H135L129.500 162C129 167 125 169 119 169H81C75 169 71 167 70.500 162Z" fill={liquid} />
    <ellipse cx="100" cy="64" rx="35" ry="7" fill={foam ?? liquid} />
    <path d="M62 34H138L130 164C129 170 124 173 118 173H82C76 173 71 170 70 164Z" fill="none" stroke="#d9c4d8" strokeWidth="3" />
    <ellipse cx="100" cy="34" rx="38" ry="7.5" fill="none" stroke="#d9c4d8" strokeWidth="3" />
    <path d="M76 80 80 150" stroke="#fff" strokeOpacity="0.7" strokeWidth="5" strokeLinecap="round" />
    {children}
  </>
);

const VECTOR: Record<string, ReactNode> = {
  "chicken-wrap": (
    <Plate>
      {[0, 1].map((index) => (
        <g key={index} transform={`translate(${72 + index * 50} ${98 + index * 10}) rotate(${index ? 14 : -16})`}>
          <rect x="-22" y="-42" width="44" height="76" rx="18" fill="#ecc99a" />
          <path d="M-14 -4C-6 4 8 6 16 -2M-12 14C-4 22 8 22 15 16" stroke="#d3a56d" strokeWidth="3" fill="none" strokeLinecap="round" />
          <ellipse cx="0" cy="-32" rx="21" ry="13" fill="#f7dfba" />
          <ellipse cx="0" cy="-32" rx="16" ry="9" fill="#a9c78b" />
          <circle cx="-6" cy="-34" r="5" fill="#e2786c" />
          <circle cx="6" cy="-32" r="5.5" fill="#f3d5b0" />
          <circle cx="0" cy="-27" r="4" fill="#b79bd0" />
        </g>
      ))}
    </Plate>
  ),
  "salmon-bowl": (
    <Bowl>
      <Rice x={70} y={84} r={26} />
      <Fillet x={118} y={76} color="#f2a182" line="#fbd0ba" />
      <g transform="translate(74 104)">
        {[0, 9, 18].map((dx) => (
          <path key={dx} d={`M${dx - 8} 4C${dx - 6} -9 ${dx + 6} -9 ${dx + 8} 2`} fill="none" stroke="#a9c98a" strokeWidth="6" strokeLinecap="round" />
        ))}
      </g>
      {[[124, 104], [134, 99], [142, 105], [131, 109]].map(([cx, cy]) => (
        <ellipse key={`${cx}`} cx={cx} cy={cy} rx="5.4" ry="4" fill="#93b97a" />
      ))}
    </Bowl>
  ),
  "chicken-donburi": (
    <Bowl>
      <ellipse cx="100" cy="88" rx="62" ry="28" fill="#fbe3a4" />
      <path d="M52 84C70 70 96 98 122 78S152 92 148 96C130 112 74 112 52 84Z" fill="#f8cf72" opacity="0.85" />
      {[[76, 82], [100, 92], [122, 80], [90, 74], [130, 96]].map(([cx, cy], index) => (
        <rect key={`${cx}`} x={cx - 10} y={cy - 7} width="20" height="14" rx="6" fill="#dfa06d" transform={`rotate(${index * 24} ${cx} ${cy})`} />
      ))}
      <Onion x={100} y={78} />
      <Onion x={74} y={96} />
    </Bowl>
  ),
  "teriyaki-donburi": (
    <Bowl>
      <Rice x={66} y={86} r={26} />
      <Slices x={96} y={84} color="#c98350" edge="#8f5530" count={5} />
      <Broccoli x={66} y={106} />
      {[[104, 74], [116, 82], [128, 78], [138, 90]].map(([cx, cy]) => (
        <circle key={`${cx}`} cx={cx} cy={cy} r="1.8" fill="#fff4d8" />
      ))}
      <Onion x={134} y={104} />
    </Bowl>
  ),
  "chicken-rice-bowl": (
    <Bowl>
      <Rice x={68} y={84} r={27} />
      <Slices x={98} y={82} color="#f0c795" edge="#c98f56" />
      <Cucumber x={64} y={106} />
      <Tomato x={118} y={108} />
      <Tomato x={134} y={104} />
    </Bowl>
  ),
  "grilled-fish-rice": (
    <Plate>
      <Rice x={64} y={88} r={25} />
      <Fillet x={116} y={98} color="#f5dfc0" line="#c99a63" />
      <path d="M66 126 96 120M70 132 100 126M76 137 104 132" stroke="#86ad73" strokeWidth="5" strokeLinecap="round" />
      <Tomato x={124} y={126} />
      <Tomato x={139} y={120} />
    </Plate>
  ),
  "steamed-fish-tofu": (
    <Plate>
      <Fillet x={104} y={90} color="#fdf3e4" line="#e6cfae" angle={-6} />
      <Onion x={100} y={82} />
      <Onion x={118} y={86} />
      <Tofu x={68} y={122} />
      <Tofu x={98} y={128} />
      <Tofu x={128} y={122} />
    </Plate>
  ),
  "chicken-sweet-potato": (
    <Plate>
      <Slices x={58} y={98} color="#f0c795" edge="#c98f56" />
      {[[120, 84], [136, 98], [122, 108]].map(([cx, cy]) => (
        <g key={`${cx}${cy}`}>
          <ellipse cx={cx} cy={cy} rx="13" ry="10" fill="#c96f45" />
          <ellipse cx={cx} cy={cy - 1.5} rx="10.500" ry="7.500" fill="#f3a765" />
        </g>
      ))}
      <Broccoli x={84} y={130} />
      <Broccoli x={106} y={134} />
    </Plate>
  ),
  "salmon-vegetables": (
    <Plate>
      <Fillet x={108} y={84} color="#f2a182" line="#fbd0ba" />
      <Broccoli x={66} y={106} />
      <Broccoli x={84} y={122} />
      <path d="M108 126 142 114M112 133 146 121" stroke="#86ad73" strokeWidth="5.5" strokeLinecap="round" />
      <Tomato x={134} y={104} />
      <Tomato x={60} y={86} />
    </Plate>
  ),
  "yogurt-cup": (
    <>
      <ellipse cx="104" cy="172" rx="52" ry="9" fill="#f3c9ae" opacity="0.55" />
      <path d="M52 70H148L136 162C135 168 130 172 124 172H76C70 172 65 168 64 162Z" fill="#f1c0cb" />
      <path d="M58 104H142L139 130H61Z" fill="#fff" opacity="0.6" />
      <ellipse cx="100" cy="70" rx="48" ry="17" fill="#e6a8b6" />
      <ellipse cx="100" cy="68" rx="41" ry="13" fill="#fffdf9" />
      <path d="M72 66C84 54 112 56 124 66" fill="none" stroke="#efe6dc" strokeWidth="4" strokeLinecap="round" />
      {[[86, 62], [102, 57], [116, 64]].map(([cx, cy]) => (
        <circle key={`${cx}`} cx={cx} cy={cy} r="7" fill="#8f84c4" />
      ))}
    </>
  ),
  "protein-shake": (
    <Glass liquid="#e9c7b4" foam="#f6e3d8">
      <path d="M118 10 108 66" stroke="#d88ead" strokeWidth="6" strokeLinecap="round" />
    </Glass>
  ),
  "soy-milk": (
    <Glass liquid="#fbf1de" foam="#fffaf0">
      {[[40, 158], [28, 166], [46, 170]].map(([cx, cy]) => (
        <ellipse key={`${cx}`} cx={cx} cy={cy} rx="8" ry="6.500" fill="#e8cf9c" />
      ))}
    </Glass>
  ),
  apple: (
    <>
      <ellipse cx="104" cy="170" rx="52" ry="9" fill="#f3c9ae" opacity="0.55" />
      <path d="M100 66C78 48 40 58 40 104C40 146 70 172 88 170C96 169 104 169 112 170C130 172 160 146 160 104C160 58 122 48 100 66Z" fill="#e58b86" />
      <path d="M56 92C58 78 66 70 76 70" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="6" strokeLinecap="round" />
      <path d="M100 68C99 56 102 44 110 36" fill="none" stroke="#8a6250" strokeWidth="5" strokeLinecap="round" />
      <path d="M106 50C116 32 136 30 148 38C140 54 122 60 106 50Z" fill="#9dbb8b" />
    </>
  ),
  almonds: (
    <>
      <ellipse cx="102" cy="164" rx="66" ry="10" fill="#f3c9ae" opacity="0.55" />
      {[[70, 128, -24], [106, 138, 12], [138, 122, 38], [88, 98, 20], [122, 92, -18], [104, 64, 4]].map(([cx, cy, angle]) => (
        <g key={`${cx}`} transform={`translate(${cx} ${cy}) rotate(${angle})`}>
          <path d="M0 -26C16 -14 18 10 0 24C-18 10 -16 -14 0 -26Z" fill="#cf9b6b" />
          <path d="M-6 -10C-8 0 -7 8 -4 14M3 -14C5 -2 5 8 2 16" fill="none" stroke="#a87446" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  edamame: (
    <Bowl>
      {[[70, 84, -20], [106, 78, 14], [132, 90, -34], [88, 102, 10], [120, 106, -8]].map(([cx, cy, angle]) => (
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
          <path key={angle} d="M0 0C-11 -8 -15 -24 -6 -35C-3 -38 3 -38 6 -35C15 -24 11 -8 0 0Z" transform={`rotate(${angle})`} fill="#fff" opacity="0.8" />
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
  priority = false,
}: {
  imageKey: string | null;
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  const base = cn("relative shrink-0 overflow-hidden rounded-lg bg-[#fff4ea]", className);
  if (imageKey && PAINTED.has(imageKey)) {
    return (
      <span className={cn("block", base)}>
        <Image src={`/meals/${imageKey}.webp`} alt="" fill sizes={sizes} preload={priority} className="object-cover" />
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

export const vectorMealArt = VECTOR;
