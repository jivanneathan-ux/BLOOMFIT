import { useId } from "react";
import { TULIP_FLOWER, type MonthFlower } from "@/lib/flower";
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

/** A teardrop petal path of the given length and half-width, pointing up from the origin. */
const teardrop = (len: number, wid: number) =>
  `M0 0C${-wid} ${-len * 0.3} ${-wid * 0.8} ${-len * 0.75} 0 ${-len}C${wid * 0.8} ${-len * 0.75} ${wid} ${-len * 0.3} 0 0Z`;

/** This month's species as a closed bud, centred on the stem top. */
function SpeciesBud({ flower }: { flower: MonthFlower }) {
  const [p0, p1] = flower.petal;
  if (flower.key === "lavender") {
    return (
      <g transform="translate(110 92)">
        {[0, 1, 2, 3, 4].map((i) => (
          <ellipse
            key={i}
            cx={i % 2 ? 4 : -4}
            cy={-8 - i * 9}
            rx={7 - i * 0.5}
            ry={9 - i * 0.7}
            fill={i % 2 ? p1 : p0}
          />
        ))}
        <ellipse cx="0" cy={-56} rx="4" ry="7" fill={p0} />
      </g>
    );
  }
  if (flower.key === "snowdrop") {
    return (
      <g transform="translate(110 78)">
        <circle cx="0" cy="-14" r="5.5" fill={flower.centre} />
        <path
          d="M0 18C-13 13 -15 -12 -5 -20C-1 -15 1 -15 5 -20C15 -12 13 13 0 18Z"
          fill="#ffffff"
          stroke="#a9c48a"
          strokeWidth="2.2"
        />
        <path d="M-6 14C-2 17 2 17 6 14L4 19C1 21 -1 21 -4 19Z" fill={p1} />
      </g>
    );
  }
  if (
    flower.key === "sunflower" ||
    flower.key === "daisy" ||
    flower.key === "dandelion"
  ) {
    return (
      <g transform="translate(110 90)">
        <path d="M-21 8C-21 -19 21 -19 21 8Z" fill="#7da05f" />
        {[-17, -9, 0, 9, 17].map((x) => (
          <circle key={x} cx={x} cy={-12 + Math.abs(x) * 0.35} r="4" fill={p0} />
        ))}
        <path d="M-21 8C-10 13 10 13 21 8C10 4 -10 4 -21 8Z" fill="#94aa8c" />
      </g>
    );
  }
  if (flower.key === "lily") {
    return (
      <g transform="translate(110 96)">
        <path
          d="M0 10C-11 -8 -9 -38 0 -56C9 -38 11 -8 0 10Z"
          fill={p0}
          stroke={p1}
          strokeWidth="1.5"
        />
        <path d="M0 8C-5 -10 -4 -34 0 -48C4 -34 5 -10 0 8Z" fill={p1} opacity="0.85" />
        <path d="M-14 2C-8 10 -3 12 0 12C3 12 8 10 14 2C8 6 -8 6 -14 2Z" fill="#94aa8c" />
      </g>
    );
  }
  if (flower.key === "orchid") {
    return (
      <g transform="translate(110 94)">
        <path
          d="M0 8C-13 -6 -13 -36 -3 -50C0 -42 3 -42 6 -52C15 -36 13 -6 0 8Z"
          fill={p0}
        />
        <path d="M0 6C-7 -10 -6 -34 1 -46C7 -32 6 -10 0 6Z" fill={p1} opacity="0.9" />
        <path d="M-12 0C-7 8 -3 10 0 10C3 10 7 8 12 0C6 3 -6 3 -12 0Z" fill="#94aa8c" />
      </g>
    );
  }
  /* tulip, rose, peony, marigold, chrysanthemum: a closed cup of petals */
  return (
    <g transform="translate(110 88)">
      <path
        d="M0 4C-26 -4 -26 -42 -8 -58C-2 -46 2 -46 8 -58C26 -42 26 -4 0 4Z"
        fill={p0}
      />
      <path d="M0 4C-15 -8 -14 -44 0 -62C14 -44 15 -8 0 4Z" fill={p1} opacity="0.9" />
      <path
        d="M-18 -8C-14 6 -6 10 0 10C6 10 14 6 18 -8C10 -4 6 -2 0 -4C-6 -2 -10 -4 -18 -8Z"
        fill="#94aa8c"
      />
    </g>
  );
}

/** This month's species in full bloom, centred at (110, 72) unless it hangs or spikes. */
function SpeciesBloom({ flower }: { flower: MonthFlower }) {
  const [p0, p1] = flower.petal;
  const petalLen = Math.min(84, Math.max(30, flower.petalLength * 95));
  const petalWid = Math.min(32, Math.max(6, flower.petalWidth * 52));

  if (flower.key === "lavender") {
    return (
      <g transform="translate(110 88)">
        {Array.from({ length: 9 }, (_, i) => (
          <ellipse
            key={i}
            cx={i % 2 ? 5 : -5}
            cy={-6 - i * 7.5}
            rx={8 - i * 0.45}
            ry={9.5 - i * 0.55}
            fill={i % 2 ? p1 : p0}
          />
        ))}
        <ellipse cx="0" cy="-76" rx="4.5" ry="8" fill={p0} />
        <ellipse cx="-9" cy="-26" rx="5" ry="7" fill={p1} transform="rotate(-24 -9 -26)" />
        <ellipse cx="9" cy="-38" rx="5" ry="7" fill={p0} transform="rotate(24 9 -38)" />
      </g>
    );
  }

  if (flower.key === "snowdrop") {
    return (
      <g transform="translate(110 68)">
        <path d="M0 -16C-4 -8 -4 -2 0 2C4 -2 4 -8 0 -16Z" fill={flower.centre} />
        {[180 - 40, 180, 180 + 40].map((angle) => (
          <path
            key={angle}
            d={teardrop(58, 15)}
            transform={`rotate(${angle})`}
            fill="#ffffff"
            stroke="#a9c48a"
            strokeWidth="2"
          />
        ))}
        {[180 - 16, 180 + 16].map((angle) => (
          <path
            key={angle}
            d={teardrop(30, 9)}
            transform={`rotate(${angle})`}
            fill={p1}
            opacity="0.95"
          />
        ))}
      </g>
    );
  }

  if (flower.key === "sunflower") {
    const seeds = [
      { r: 7, n: 5, s: 2.2 },
      { r: 14, n: 9, s: 2.4 },
      { r: 21, n: 13, s: 2.6 },
      { r: 27, n: 17, s: 2.6 },
    ];
    return (
      <g transform="translate(110 72)">
        {ring(flower.outerCount).map((angle) => (
          <path key={angle} d={teardrop(66, 11)} transform={`rotate(${angle})`} fill={p0} />
        ))}
        {ring(flower.outerCount, 11).map((angle) => (
          <path key={angle} d={teardrop(52, 9)} transform={`rotate(${angle})`} fill={p1} opacity="0.85" />
        ))}
        <circle r="31" fill={flower.centre} />
        {seeds.map(({ r, n, s }) =>
          Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2 + r;
            return (
              <circle
                key={`${r}-${i}`}
                cx={Math.cos(a) * r}
                cy={Math.sin(a) * r}
                r={s}
                fill="#5d3a17"
                opacity="0.55"
              />
            );
          }),
        )}
        <path d="M-22 -18A28 28 0 0 1 18 -22" fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" />
      </g>
    );
  }

  if (flower.key === "daisy" || flower.key === "dandelion") {
    const inner = flower.key === "dandelion";
    return (
      <g transform="translate(110 72)">
        {ring(flower.outerCount).map((angle) => (
          <path
            key={angle}
            d={teardrop(inner ? 46 : 60, inner ? 6.5 : 10)}
            transform={`rotate(${angle})`}
            fill={p0}
            stroke={inner ? "none" : "#e7dbc4"}
            strokeWidth="1.4"
          />
        ))}
        {inner
          ? ring(11, 16).map((angle) => (
              <path key={angle} d={teardrop(28, 5)} transform={`rotate(${angle})`} fill={p1} />
            ))
          : null}
        <circle r={inner ? 13 : 16} fill={flower.centre} />
        {ring(8).map((angle) => (
          <circle key={angle} cx="0" cy={inner ? -7 : -9} r="1.8" fill="#fff" opacity="0.55" transform={`rotate(${angle})`} />
        ))}
      </g>
    );
  }

  if (flower.key === "lily") {
    return (
      <g transform="translate(110 74)">
        {ring(6, 10).map((angle) => (
          <path
            key={angle}
            d={teardrop(84, 19)}
            transform={`rotate(${angle})`}
            fill={p0}
            stroke={p1}
            strokeWidth="1.6"
          />
        ))}
        {ring(6, 40).map((angle) => (
          <path key={angle} d={teardrop(64, 15)} transform={`rotate(${angle})`} fill={p1} opacity="0.9" />
        ))}
        {ring(5, 18).map((angle) => (
          <g key={angle} transform={`rotate(${angle})`}>
            <path d="M0 0C4 -15 10 -26 17 -32" fill="none" stroke="#f3e3d3" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="17" cy="-32" r="4.2" fill={flower.centre} />
          </g>
        ))}
        <circle r="5" fill="#c96a24" />
      </g>
    );
  }

  if (flower.key === "orchid") {
    return (
      <g transform="translate(110 72)">
        {ring(5, 12).map((angle) => (
          <path
            key={angle}
            d={teardrop(62, 30)}
            transform={`rotate(${angle})`}
            fill={p0}
            stroke="#fff"
            strokeOpacity="0.45"
            strokeWidth="1.4"
          />
        ))}
        {[150, 210].map((angle) => (
          <path key={angle} d={teardrop(34, 17)} transform={`rotate(${angle})`} fill={p1} />
        ))}
        <circle r="8.5" fill={flower.centre} />
        <path d="M-6 4C-3 12 3 12 6 4C3 7 -3 7 -6 4Z" fill="#fff" opacity="0.9" />
        <circle cx="-2.5" cy="-2.5" r="2.2" fill="#fff" opacity="0.8" />
      </g>
    );
  }

  /* Layered cup flowers: tulip, rose, peony, marigold, chrysanthemum */
  return (
    <g transform="translate(110 72)">
      {ring(flower.outerCount).map((angle) => (
        <path
          key={angle}
          d={teardrop(petalLen, petalWid)}
          transform={`rotate(${angle})`}
          fill={p0}
          stroke="#fff"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
      ))}
      {flower.innerCount > 0
        ? ring(flower.innerCount, 180 / flower.innerCount).map((angle) => (
            <path
              key={angle}
              d={teardrop(petalLen * 0.68, petalWid * 0.78)}
              transform={`rotate(${angle})`}
              fill={p1}
              opacity="0.95"
              stroke="#fff"
              strokeOpacity="0.35"
              strokeWidth="1.2"
            />
          ))
        : null}
      {flower.key === "rose" ? (
        <>
          <circle r="11" fill={flower.centre} />
          <path
            d="M-6 3A7.5 7.5 0 1 1 5 -6A4.5 4.5 0 1 0 -3 2"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.55"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle r="10" fill={flower.centre} />
          {ring(flower.key === "tulip" ? 8 : 6).map((angle) => (
            <circle key={angle} cx="0" cy="-6.5" r="1.7" fill="#fff" opacity="0.6" transform={`rotate(${angle})`} />
          ))}
        </>
      )}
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

/** The monthly flower, one drawing per growth stage. The species changes with the month. */
export function GrowthFlower({
  stage,
  flower = TULIP_FLOWER,
  className,
  still = false,
}: {
  stage: GrowthStage;
  /** This month's species; December's tulip everywhere it is not passed. */
  flower?: MonthFlower;
  className?: string;
  still?: boolean;
}) {
  const id = useId();
  const pot = `${id}-pot`;
  const leaf = `${id}-leaf`;
  const leafFill = `url(#${leaf})`;
  const stem = { fill: "none", stroke: "#8fa588", strokeWidth: 5, strokeLinecap: "round" as const };
  const label =
    stage === "bud"
      ? `A ${flower.name.toLowerCase()} bud, still closed`
      : stage === "bloom"
        ? `A ${flower.name.toLowerCase()} in full bloom`
        : STAGE_LABEL[stage];

  return (
    <svg
      viewBox="0 0 220 240"
      className={cn("h-48 w-auto", className)}
      role="img"
      aria-label={label}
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

        {stage === "bud" ? <SpeciesBud flower={flower} /> : null}
        {stage === "bloom" ? <SpeciesBloom flower={flower} /> : null}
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
            fill={flower.petal[0]}
            opacity="0.7"
          />
        </g>
      ) : null}
    </svg>
  );
}
