import type { SetDraft } from "@/lib/session";
import { normalizeExerciseNotes, type ExerciseNotes } from "@/lib/workouts";

/** The set she is resting after, and when the rest is over. */
export interface Rest {
  endsAt: number;
  seconds: number;
  position: number;
  index: number;
  next: string;
}

interface Stored {
  drafts: SetDraft[][];
  rest: Rest | null;
  /** Reminders typed during the workout, kept on the phone until it finishes. */
  notes: ExerciseNotes;
}

const PREFIX = "bloomfit-session-";
const SOUND = "bloomfit-sound";

const isDraft = (value: unknown): value is SetDraft => {
  if (typeof value !== "object" || value === null) return false;
  const set = value as Record<string, unknown>;
  return (
    typeof set.weight === "string" &&
    typeof set.reps === "string" &&
    typeof set.seconds === "string" &&
    typeof set.done === "boolean" &&
    typeof set.saved === "boolean" &&
    (set.rir === null || typeof set.rir === "number")
  );
};

/** What this phone remembers of an unfinished session. Anything unexpected counts as nothing. */
export function readSession(id: string): Stored | null {
  try {
    const stored = JSON.parse(localStorage.getItem(PREFIX + id) ?? "null") as Partial<Stored> | null;
    if (!stored || !Array.isArray(stored.drafts)) return null;
    if (!stored.drafts.every((sets) => Array.isArray(sets) && sets.every(isDraft))) return null;
    const rest = stored.rest;
    return {
      drafts: stored.drafts,
      rest: rest && typeof rest.endsAt === "number" && rest.endsAt > Date.now() ? rest : null,
      notes: normalizeExerciseNotes(stored.notes),
    };
  } catch {
    return null;
  }
}

export function writeSession(id: string, stored: Stored) {
  try {
    localStorage.setItem(PREFIX + id, JSON.stringify(stored));
  } catch {
    // Storage can be full or blocked. The session is still saved online.
  }
}

/** Called after finishing, and for every session when someone signs out. */
export function clearSessions(id?: string) {
  try {
    if (id) return localStorage.removeItem(PREFIX + id);
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX)) localStorage.removeItem(key);
  } catch {
    // Nothing stored, nothing to clear.
  }
}

export function readSound() {
  try {
    return localStorage.getItem(SOUND) !== "off";
  } catch {
    return true;
  }
}

export function writeSound(on: boolean) {
  try {
    localStorage.setItem(SOUND, on ? "on" : "off");
  } catch {
    // Applies to this visit only.
  }
}
