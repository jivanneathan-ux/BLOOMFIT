import { describe, expect, it } from "vitest";
import {
  DEFAULT_PANDA_LOOK,
  GLASSES_KEYS,
  HAT_KEYS,
  OUTFIT_KEYS,
  PROP_KEYS,
  pandaLookKey,
  pandaLookOf,
  randomPandaLook,
} from "@/lib/panda-look";

describe("pandaLookOf", () => {
  it("defaults a profile that has never dressed her", () => {
    expect(pandaLookOf({})).toEqual(DEFAULT_PANDA_LOOK);
    expect(pandaLookOf({ panda_hat: null, panda_outfit: null })).toEqual(DEFAULT_PANDA_LOOK);
  });

  it("reads the saved pieces", () => {
    expect(
      pandaLookOf({
        panda_hat: "crown",
        panda_glasses: "hearts",
        panda_outfit: "dress",
        panda_prop: "wand",
      }),
    ).toEqual({ hat: "crown", glasses: "hearts", outfit: "dress", prop: "wand" });
  });

  it("settles unknown values back to the defaults, piece by piece", () => {
    expect(
      pandaLookOf({
        panda_hat: "wizard",
        panda_glasses: "round",
        panda_outfit: "spacesuit",
        panda_prop: "balloon",
      }),
    ).toEqual({ hat: "none", glasses: "round", outfit: "bow", prop: "balloon" });
  });
});

describe("randomPandaLook", () => {
  it("only ever picks catalog pieces", () => {
    for (let i = 0; i < 200; i++) {
      const look = randomPandaLook();
      expect(HAT_KEYS).toContain(look.hat);
      expect(GLASSES_KEYS).toContain(look.glasses);
      expect(OUTFIT_KEYS).toContain(look.outfit);
      expect(PROP_KEYS).toContain(look.prop);
    }
  });

  it("is driven by the supplied random source", () => {
    expect(randomPandaLook(() => 0)).toEqual({
      hat: HAT_KEYS[0],
      glasses: GLASSES_KEYS[0],
      outfit: OUTFIT_KEYS[0],
      prop: PROP_KEYS[0],
    });
    expect(randomPandaLook(() => 0.999)).toEqual({
      hat: HAT_KEYS[HAT_KEYS.length - 1],
      glasses: GLASSES_KEYS[GLASSES_KEYS.length - 1],
      outfit: OUTFIT_KEYS[OUTFIT_KEYS.length - 1],
      prop: PROP_KEYS[PROP_KEYS.length - 1],
    });
  });
});

describe("pandaLookKey", () => {
  it("matches equal looks and separates different ones", () => {
    expect(pandaLookKey(DEFAULT_PANDA_LOOK)).toBe(pandaLookKey({ ...DEFAULT_PANDA_LOOK }));
    expect(pandaLookKey({ ...DEFAULT_PANDA_LOOK, hat: "crown" })).not.toBe(
      pandaLookKey(DEFAULT_PANDA_LOOK),
    );
  });
});
