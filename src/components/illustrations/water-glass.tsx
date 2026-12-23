import { useId } from "react";
import { clamp, cn } from "@/lib/utils";

/** A carafe that fills up through the day, with a sprig of lavender in it. */
export function WaterGlass({ percent, className }: { percent: number; className?: string }) {
  const id = useId();
  const clip = `${id}-clip`;
  const water = `${id}-water`;
  const level = 204 - clamp(percent, 0, 100) * 1.52;
  const outline =
    "M52 34H108V62C108 74 130 86 130 118V190C130 203 121 212 108 212H52C39 212 30 203 30 190V118C30 86 52 74 52 62Z";

  return (
    <svg viewBox="0 0 160 224" className={cn("h-44 w-auto", className)} aria-hidden>
      <defs>
        <clipPath id={clip}>
          <path d={outline} />
        </clipPath>
        <linearGradient id={water} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfd9f7" />
          <stop offset="1" stopColor="#b9a9e6" />
        </linearGradient>
      </defs>
      <ellipse cx="80" cy="215" rx="54" ry="6" fill="#765365" opacity="0.1" />
      <path d={outline} fill="var(--card)" fillOpacity="0.75" />
      <g clipPath={`url(#${clip})`}>
        <g
          className="transition-transform duration-1000 ease-petal"
          style={{ transform: `translateY(${level}px)` }}
        >
          <path
            className="animate-[wave_5s_linear_infinite] motion-reduce:animate-none"
            d="M-160 6C-140 -2 -120 -2 -100 6S-60 14 -40 6S0 -2 20 6S60 14 80 6S120 -2 140 6S180 14 200 6V220H-160Z"
            fill="var(--lavender-deep)"
            opacity="0.45"
          />
          <path d="M0 6C22 0 44 0 80 6S138 12 160 6V220H0Z" fill={`url(#${water})`} />
        </g>
      </g>
      <path
        d="M92 206C90 160 84 100 98 14"
        fill="none"
        stroke="#8fa588"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <g fill="#a48fd0">
        {[0, 1, 2, 3, 4].map((row) => (
          <g
            key={row}
            transform={`translate(${98.5 - row * 1.3} ${5 + row * 8.5}) scale(${0.72 + row * 0.07})`}
          >
            <ellipse cx="-5" cy="0" rx="4.8" ry="3.6" transform="rotate(24)" />
            <ellipse cx="5" cy="1" rx="4.8" ry="3.6" transform="rotate(-24)" />
          </g>
        ))}
      </g>
      <path d={outline} fill="none" stroke="var(--lavender-deep)" strokeWidth="3.4" strokeLinejoin="round" />
      <path d="M46 34H114" stroke="var(--lavender-deep)" strokeWidth="6.5" strokeLinecap="round" />
      <path d="M42 122V178" stroke="#fff" strokeOpacity="0.85" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
