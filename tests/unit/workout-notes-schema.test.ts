import { describe, expect, it } from "vitest";
import { exerciseNotesSchema, finishSchema } from "@/lib/validation/schemas";

describe("exercise notes validation", () => {
  it("trims notes and drops blanks before storage", () => {
    expect(exerciseNotesSchema.parse({ "0": "  Seat on 4  ", "1": "   " })).toEqual({
      "0": "Seat on 4",
    });
  });

  it("rejects notes keyed outside the session", () => {
    expect(exerciseNotesSchema.safeParse({ "61": "Seat on 4" }).success).toBe(false);
    expect(exerciseNotesSchema.safeParse({ seat: "Seat on 4" }).success).toBe(false);
  });

  it("defaults a finished workout to no exercise notes", () => {
    expect(finishSchema.parse({ sets: [], duration_seconds: 60 }).exercise_notes).toEqual({});
    expect(
      finishSchema.parse({
        sets: [],
        duration_seconds: 60,
        exercise_notes: { "2": "  Felt strong  " },
      }).exercise_notes,
    ).toEqual({ "2": "Felt strong" });
  });
});
