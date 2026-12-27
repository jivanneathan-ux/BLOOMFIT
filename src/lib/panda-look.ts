/**
 * Pinky's saved outfit: what she wears in every appearance. Each category
 * has a small catalog; anything unknown falls back to the default piece, so
 * an old account (or a typo) still dresses her sensibly.
 *
 * The outfit default is "bow" — her signature neck bow. It doubles as the
 * untouched sentinel: while she has never dressed Pinky up herself, a
 * badge win (medal, scarf, sun hat) still shows through, exactly as it did
 * before the wardrobe existed. Picking any outfit herself replaces it.
 */

export const HAT_KEYS = [
  "none",
  "party",
  "crown",
  "cap",
  "beanie",
  "sunhat",
  "cat-ears",
  "flower-crown",
] as const;
export type PandaHat = (typeof HAT_KEYS)[number];

export const GLASSES_KEYS = ["none", "round", "sunglasses", "hearts", "stars"] as const;
export type PandaGlasses = (typeof GLASSES_KEYS)[number];

export const OUTFIT_KEYS = [
  "bow",
  "none",
  "medal",
  "scarf",
  "dress",
  "cape",
  "hoodie",
  "pyjamas",
  "tuxedo",
] as const;
export type PandaOutfit = (typeof OUTFIT_KEYS)[number];

export const PROP_KEYS = ["none", "balloon", "cupcake", "wand", "icecream", "plush"] as const;
export type PandaProp = (typeof PROP_KEYS)[number];

export interface PandaLook {
  hat: PandaHat;
  glasses: PandaGlasses;
  outfit: PandaOutfit;
  prop: PandaProp;
}

export const DEFAULT_PANDA_LOOK: PandaLook = {
  hat: "none",
  glasses: "none",
  outfit: "bow",
  prop: "none",
};

export interface LookOption<T extends string> {
  key: T;
  label: string;
  /** Signature colour, shown as a swatch in the dressing-room picker. */
  swatch: string | null;
}

export const HAT_OPTIONS: LookOption<PandaHat>[] = [
  { key: "none", label: "No hat", swatch: null },
  { key: "party", label: "Party hat", swatch: "#f28bb4" },
  { key: "crown", label: "Crown", swatch: "#e8b954" },
  { key: "cap", label: "Cap", swatch: "#e7549c" },
  { key: "beanie", label: "Beanie", swatch: "#b3a1e6" },
  { key: "sunhat", label: "Sun hat", swatch: "#eed9a8" },
  { key: "cat-ears", label: "Cat ears", swatch: "#f6b3c1" },
  { key: "flower-crown", label: "Flower crown", swatch: "#f2a9c6" },
];

export const GLASSES_OPTIONS: LookOption<PandaGlasses>[] = [
  { key: "none", label: "No glasses", swatch: null },
  { key: "round", label: "Round glasses", swatch: "#7a3b52" },
  { key: "sunglasses", label: "Sunglasses", swatch: "#2e1a22" },
  { key: "hearts", label: "Heart glasses", swatch: "#f28bb4" },
  { key: "stars", label: "Star shades", swatch: "#e8b954" },
];

export const OUTFIT_OPTIONS: LookOption<PandaOutfit>[] = [
  { key: "bow", label: "Signature bow", swatch: "#b3a1e6" },
  { key: "none", label: "Plain fur", swatch: "#fff8ee" },
  { key: "medal", label: "Winner's medal", swatch: "#e8b954" },
  { key: "scarf", label: "Cosy scarf", swatch: "#d88ead" },
  { key: "dress", label: "Party dress", swatch: "#f08bb0" },
  { key: "cape", label: "Superhero cape", swatch: "#e0483e" },
  { key: "hoodie", label: "Hoodie", swatch: "#9fd8c0" },
  { key: "pyjamas", label: "Pyjamas", swatch: "#a8c8ec" },
  { key: "tuxedo", label: "Tuxedo", swatch: "#4a4450" },
];

export const PROP_OPTIONS: LookOption<PandaProp>[] = [
  { key: "none", label: "Nothing", swatch: null },
  { key: "balloon", label: "Balloon", swatch: "#f28bb4" },
  { key: "cupcake", label: "Cupcake", swatch: "#c98f6b" },
  { key: "wand", label: "Magic wand", swatch: "#e8b954" },
  { key: "icecream", label: "Ice cream", swatch: "#f6b3c1" },
  { key: "plush", label: "Mini plush", swatch: "#fff8ee" },
];

const HATS = new Set<string>(HAT_KEYS);
const GLASSES = new Set<string>(GLASSES_KEYS);
const OUTFITS = new Set<string>(OUTFIT_KEYS);
const PROPS = new Set<string>(PROP_KEYS);

/** The outfit saved on a profile row, with unknowns settled to defaults. */
export function pandaLookOf(profile: {
  panda_hat?: string | null;
  panda_glasses?: string | null;
  panda_outfit?: string | null;
  panda_prop?: string | null;
}): PandaLook {
  return {
    hat: profile.panda_hat && HATS.has(profile.panda_hat) ? (profile.panda_hat as PandaHat) : "none",
    glasses:
      profile.panda_glasses && GLASSES.has(profile.panda_glasses)
        ? (profile.panda_glasses as PandaGlasses)
        : "none",
    outfit:
      profile.panda_outfit && OUTFITS.has(profile.panda_outfit)
        ? (profile.panda_outfit as PandaOutfit)
        : "bow",
    prop:
      profile.panda_prop && PROPS.has(profile.panda_prop) ? (profile.panda_prop as PandaProp) : "none",
  };
}

/** A stable string for effect dependencies and change checks. */
export function pandaLookKey(look: PandaLook): string {
  return `${look.hat}|${look.glasses}|${look.outfit}|${look.prop}`;
}

function pick<T extends string>(keys: readonly T[], rng: () => number): T {
  return keys[Math.min(keys.length - 1, Math.floor(rng() * keys.length))];
}

/** A surprise outfit: a random piece from every category. */
export function randomPandaLook(rng: () => number = Math.random): PandaLook {
  return {
    hat: pick(HAT_KEYS, rng),
    glasses: pick(GLASSES_KEYS, rng),
    outfit: pick(OUTFIT_KEYS, rng),
    prop: pick(PROP_KEYS, rng),
  };
}
