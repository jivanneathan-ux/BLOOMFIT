import { describe, expect, it } from "vitest";
import {
  buildSets,
  carryWeight,
  countSets,
  doneInputs,
  holdAt,
  holdSteps,
  missingFrom,
  nextOpenExercise,
  restoreSets,
  sessionMinutes,
  toSetInput,
  type SetDraft,
} from "@/lib/session";
import { suggestProgression, type PlannedExercise, type SetResult } from "@/lib/workouts";

const squat: PlannedExercise = {
  key: "goblet-squat",
  name: "Goblet squat",
  kind: "strength",
  muscles: [],
  note: null,
  target_weight_kg: null,
  sets: 3,
  reps_min: 10,
  reps_max: 12,
  per_side: false,
  duration_seconds: null,
  rest_seconds: 60,
};
const plank: PlannedExercise = {
  ...squat,
  key: "plank",
  name: "Plank",
  kind: "timed",
  reps_min: null,
  reps_max: null,
  duration_seconds: 30,
};

const draft = (values: Partial<SetDraft> = {}): SetDraft => ({
  weight: "",
  reps: "10",
  seconds: "",
  rir: null,
  done: false,
  saved: false,
  ...values,
});
const result = (set_number: number, reps: number, weight_kg: number | null): SetResult => ({
  set_number,
  reps,
  weight_kg,
  duration_seconds: null,
  reps_in_reserve: 2,
});

describe("starting a session", () => {
  it("keeps last time's weight and reps while nearly ready for heavier", () => {
    const last = [result(1, 12, 12), result(2, 12, 12), result(3, 12, 12)];
    const suggestion = suggestProgression(squat, last, "good", 1);
    expect(suggestion.tone).toBe("almost");
    const sets = buildSets(squat, suggestion, last, []);
    expect(sets[0]).toMatchObject({ weight: "12", reps: "12", done: false });
  });

  it("prefills last time's numbers", () => {
    const last = [result(1, 10, 12), result(2, 10, 12), result(3, 9, 12)];
    const sets = buildSets(squat, suggestProgression(squat, last), last, []);
    expect(sets).toHaveLength(3);
    expect(sets[0]).toMatchObject({ weight: "12", reps: "10", done: false });
    expect(sets[2].reps).toBe("9");
  });

  it("keeps what is already in the database, including extra sets", () => {
    const logged = [result(1, 11, 14), result(4, 8, 14)];
    const sets = buildSets(squat, suggestProgression(squat, []), [], logged);
    expect(sets).toHaveLength(4);
    expect(sets.map((set) => set.done)).toEqual([true, false, false, true]);
    expect(sets[3]).toMatchObject({ reps: "8", weight: "14", saved: true });
  });
});

describe("coming back to a session", () => {
  it("keeps a set that never reached the database", () => {
    const phone = [draft({ done: true, saved: false, weight: "20" }), draft()];
    expect(restoreSets([draft(), draft()], phone)[0]).toMatchObject({
      done: true,
      saved: false,
      weight: "20",
    });
  });

  it("trusts the database over a set the phone thinks is saved", () => {
    const phone = [draft({ done: true, saved: true })];
    expect(restoreSets([draft()], phone)[0]).toMatchObject({ done: false, saved: false });
  });

  it("keeps numbers she typed without ticking", () => {
    expect(restoreSets([draft()], [draft({ weight: "17,5" })])[0]).toMatchObject({
      weight: "17,5",
      done: false,
    });
  });

  it("never loses a stored set when the phone remembers fewer rows", () => {
    const server = [draft({ done: true, saved: true }), draft({ done: true, saved: true })];
    expect(restoreSets(server, [draft()]).filter((set) => set.done)).toHaveLength(2);
  });
});

describe("ticking sets", () => {
  it("asks for what is missing", () => {
    expect(missingFrom(squat, draft({ reps: "" }))).toBe("reps");
    expect(missingFrom(squat, draft({ weight: "abc" }))).toBe("weight");
    expect(missingFrom(squat, draft())).toBeNull();
    expect(missingFrom(plank, draft({ seconds: "" }))).toBe("seconds");
  });

  it("understands a comma as a decimal point", () => {
    expect(toSetInput(squat, 0, 0, draft({ weight: "12,5" }))).toMatchObject({
      weight_kg: 12.5,
      set_number: 1,
    });
  });

  it("carries a weight forward without replacing typed ones", () => {
    const sets = [
      draft({ weight: "30", done: true }),
      draft(),
      draft({ weight: "35" }),
      draft({ done: true }),
    ];
    expect(carryWeight(sets, 0).map((set) => set.weight)).toEqual(["30", "30", "35", ""]);
  });

  it("sends only ticked sets", () => {
    const drafts = [[draft({ done: true }), draft()], [draft({ seconds: "30", done: true })]];
    expect(doneInputs([squat, plank], drafts)).toHaveLength(2);
    expect(countSets(drafts)).toEqual({ done: 2, total: 3, unsaved: 2 });
  });

  it("moves to the next open exercise and wraps around", () => {
    const done = [draft({ done: true })];
    const open = [draft()];
    expect(nextOpenExercise([done, open, done], 0)).toBe(1);
    expect(nextOpenExercise([open, done, done], 1)).toBe(0);
    expect(nextOpenExercise([done, done], 0)).toBeNull();
  });
});

describe("timed sets", () => {
  it("gives time to get ready and to switch sides", () => {
    expect(holdSteps(plank, 30).map((step) => step.seconds)).toEqual([5, 30]);
    expect(holdSteps({ ...plank, per_side: true }, 20).map((step) => step.seconds)).toEqual([5, 20, 5, 20]);
    expect(holdSteps({ ...plank, kind: "cardio" }, 600)).toHaveLength(1);
  });

  it("knows where it is", () => {
    const steps = holdSteps(plank, 30);
    expect(holdAt(steps, 0)).toMatchObject({ index: 0, remaining: 5 });
    expect(holdAt(steps, 5000)).toMatchObject({ index: 1, remaining: 30 });
    expect(holdAt(steps, 35000)).toBeNull();
  });
});

describe("session length", () => {
  const start = "2026-12-22T10:00:00Z";
  const at = (minutes: number) => Date.parse(start) + minutes * 60000;
  it("uses the clock for a normal session and the estimate for one left open", () => {
    expect(sessionMinutes(start, at(42), 35)).toBe(42);
    expect(sessionMinutes(start, at(700), 35)).toBe(35);
    expect(sessionMinutes(start, at(0), 35)).toBe(1);
  });
});
