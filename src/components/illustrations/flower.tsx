import { useId } from "react";
import type { GrowthStage } from "@/lib/rewards";
import { cn } from "@/lib/utils";

const PETAL = "M0 0C-15 -10 -21 -34 -8 -49C-4 -54 4 -54 8 -49C21 -34 15 -10 0 0Z";
const LEAF = "M0 0C10 -16 32 -22 52 -14C40 4 18 12 0 0Z";

const ring = (count: number, offset = 0) =>
  Array.from({ length: count }, (_, index) => offset + (360 / count) * index);

/** The five-petal mark used for the logo and small flower indicators. */
export function BloomMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="-60 -60 120 120"
      className={cn("size-8", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {ring(5).map((angle) => (
        <path key={angle} d={PETAL} transform={`rotate(${angle})`} fill="var(--petal-a, #ecaac2)" />
      ))}
      {ring(5).map((angle) => (
        <path
          key={angle}
          d="M0 -8C-3 -18 -3 -28 0 -36"
          transform={`rotate(${angle})`}
          stroke="#fff"
          strokeOpacity="0.65"
          strokeWidth="2.4"
          fill="none"
          strokeLinecap="round"
        />
      ))}
      <circle r="11" fill="#fce8d9" />
      <circle r="6.5" fill="#e9a57f" />
    </svg>
  );
}

/** A flower that opens when something is done, and rests as a quiet outline before that. */
export function HabitFlower({ done, className }: { done: boolean; className?: string }) {
  return (
    <svg viewBox="-60 -60 120 120" className={cn("size-9", className)} aria-hidden>
      {ring(6).map((angle) => (
        <path
          key={angle}
          d={PETAL}
          className="transition-all duration-500 ease-petal"
          style={{ transform: `rotate(${angle}deg) scale(${done ? 1 : 0.82})` }}
          fill={done ? "var(--rose)" : "var(--card)"}
          stroke={done ? "var(--rose)" : "color-mix(in srgb, var(--rose) 62%, transparent)"}
          strokeWidth={done ? 0 : 3.6}
          fillOpacity={done ? 0.88 : 1}
        />
      ))}
      <circle
        r="12"
        fill={done ? "#fff3e6" : "var(--card)"}
        stroke={done ? "none" : "color-mix(in srgb, var(--rose) 62%, transparent)"}
        strokeWidth="3.6"
      />
      {done ? (
        <path
          d="m-5.5 .5 3.6 3.8 7.4 -8"
          fill="none"
          stroke="#99466b"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  );
}

function Leaf({
  x,
  y,
  angle,
  size = 1,
  fill,
}: {
  x: number;
  y: number;
  angle: number;
  size?: number;
  fill: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
      <path d={LEAF} fill={fill} />
      <path
        d="M4 -2C18 -9 32 -13 46 -13"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.4"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </g>
  );
}

const STAGE_LABEL: Record<GrowthStage, string> = {
  seed: "A seed resting in its pot",
  sprout: "A small sprout with two leaves",
  plant: "A growing plant with many leaves",
  bud: "A plant with a closed flower bud",
  bloom: "A flower in full bloom",
};

/** The monthly flower, one drawing per growth stage. */
export function GrowthFlower({
  stage,
  className,
  still = false,
}: {
  stage: GrowthStage;
  className?: string;
  still?: boolean;
}) {
  const id = useId();
  const pot = `${id}-pot`;
  const leaf = `${id}-leaf`;
  const petal = `${id}-petal`;
  const inner = `${id}-inner`;
  const leafFill = `url(#${leaf})`;
  const stem = { fill: "none", stroke: "#8fa588", strokeWidth: 5, strokeLinecap: "round" as const };

  return (
    <svg
      viewBox="0 0 220 240"
      className={cn("h-48 w-auto", className)}
      role="img"
      aria-label={STAGE_LABEL[stage]}
    >
      <defs>
        <linearGradient id={pot} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f6d0dc" />
          <stop offset="1" stopColor="#dc9cb5" />
        </linearGradient>
        <linearGradient id={leaf} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#87a07f" />
          <stop offset="1" stopColor="#b7cbb0" />
        </linearGradient>
        <linearGradient id={petal} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f9d9e3" />
          <stop offset="1" stopColor="#dd8fae" />
        </linearGradient>
        <linearGradient id={inner} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f3bccd" />
          <stop offset="1" stopColor="#c9708f" />
        </linearGradient>
      </defs>

      <ellipse cx="110" cy="226" rx="62" ry="8" fill="#765365" opacity="0.1" />

      <g
        className={cn(!still && stage !== "seed" && "animate-sway")}
        style={{ transformOrigin: "110px 176px" }}
      >
        {stage === "sprout" ? (
          <>
            <path d="M110 178C110 164 109 154 110 142" {...stem} strokeWidth={4.5} />
            <Leaf x={110} y={146} angle={-24} size={0.72} fill={leafFill} />
            <g transform="matrix(-1 0 0 1 220 0)">
              <Leaf x={110} y={144} angle={-32} size={0.64} fill={leafFill} />
            </g>
          </>
        ) : null}

        {stage === "plant" || stage === "bud" || stage === "bloom" ? (
          <>
            <path
              d={stage === "plant" ? "M110 178C106 150 114 128 110 96" : "M110 178C105 146 115 118 110 84"}
              {...stem}
            />
            <Leaf x={109} y={168} angle={-16} size={1.05} fill={leafFill} />
            <Leaf x={111} y={136} angle={-34} size={0.92} fill={leafFill} />
            <g transform="matrix(-1 0 0 1 220 0)">
              <Leaf x={110} y={154} angle={-24} size={1.05} fill={leafFill} />
              <Leaf x={108} y={120} angle={-40} size={0.8} fill={leafFill} />
            </g>
            {stage === "plant" ? (
              <>
                <Leaf x={110} y={98} angle={-66} size={0.72} fill={leafFill} />
                <g transform="matrix(-1 0 0 1 220 0)">
                  <Leaf x={110} y={98} angle={-72} size={0.62} fill={leafFill} />
                </g>
              </>
            ) : null}
          </>
        ) : null}

        {stage === "bud" ? (
          <g transform="translate(110 88)">
            <path
              d="M0 4C-26 -4 -26 -42 -8 -58C-2 -46 2 -46 8 -58C26 -42 26 -4 0 4Z"
              fill={`url(#${petal})`}
            />
            <path d="M0 4C-15 -8 -14 -44 0 -62C14 -44 15 -8 0 4Z" fill={`url(#${inner})`} opacity="0.85" />
            <path
              d="M-18 -8C-14 6 -6 10 0 10C6 10 14 6 18 -8C10 -4 6 -2 0 -4C-6 -2 -10 -4 -18 -8Z"
              fill="#94aa8c"
            />
          </g>
        ) : null}

        {stage === "bloom" ? (
          <g transform="translate(110 70)">
            {ring(8, 12).map((angle) => (
              <path
                key={angle}
                d={PETAL}
                transform={`rotate(${angle}) scale(1.16)`}
                fill={`url(#${petal})`}
                stroke="#fff"
                strokeOpacity="0.5"
                strokeWidth="0.9"
              />
            ))}
            {ring(7, 30).map((angle) => (
              <path
                key={angle}
                d={PETAL}
                transform={`rotate(${angle}) scale(0.82)`}
                fill={`url(#${inner})`}
                opacity="0.9"
                stroke="#fff"
                strokeOpacity="0.4"
                strokeWidth="1"
              />
            ))}
            {ring(6, 8).map((angle) => (
              <path
                key={angle}
                d={PETAL}
                transform={`rotate(${angle}) scale(0.5)`}
                fill={`url(#${petal})`}
                stroke="#fff"
                strokeOpacity="0.5"
                strokeWidth="1.4"
              />
            ))}
            <circle r="9.5" fill="#fbe0b8" />
            {ring(8).map((angle) => (
              <circle key={angle} cx="0" cy="-6" r="1.7" fill="#d98e55" transform={`rotate(${angle})`} />
            ))}
          </g>
        ) : null}
      </g>

      <ellipse cx="110" cy="180" rx="41" ry="9" fill="#7c5a57" />
      <ellipse cx="110" cy="178" rx="37" ry="6.5" fill="#92706a" />
      {stage === "seed" ? (
        <g transform="translate(110 170) rotate(18)">
          <path d="M0 -13C10 -7 11 6 0 12C-11 6 -10 -7 0 -13Z" fill="#c98f6b" />
          <path
            d="M-3 -6C-6 -1 -5 4 -2 7"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
      ) : null}
      <path
        d="M69 180C70 201 76 219 82 224C96 229 124 229 138 224C144 219 150 201 151 180C140 191 80 191 69 180Z"
        fill={`url(#${pot})`}
      />
      <path
        d="M69 180C80 191 140 191 151 180"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.55"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M83 199C84 206 86 212 89 217"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.5"
        strokeWidth="3.4"
        strokeLinecap="round"
      />

      {stage === "bloom" ? (
        <g fill="#e9a57f">
          <path d="m42 60 2.4 6 6 2.4-6 2.4-2.4 6-2.4-6-6-2.4 6-2.4Z" opacity="0.75" />
          <path d="m184 92 1.9 4.7 4.7 1.9-4.7 1.9-1.9 4.7-1.9-4.7-4.7-1.9 4.7-1.9Z" opacity="0.6" />
          <path
            d="m172 28 1.7 4.2 4.2 1.7-4.2 1.7-1.7 4.2-1.7-4.2-4.2-1.7 4.2-1.7Z"
            fill="#a48fd0"
            opacity="0.7"
          />
        </g>
      ) : null}
    </svg>
  );
}
