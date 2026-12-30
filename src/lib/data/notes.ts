import "server-only";
import { cache } from "react";
import { z } from "zod";
import type { Viewer } from "@/lib/auth/viewer";
import type { MessageKind } from "@/lib/encouragement";
import { SHARE_KEYS } from "@/lib/sharing";
import { rows } from "./query";

export interface Note {
  id: string;
  kind: MessageKind;
  title: string | null;
  body: string;
  created_at: string;
  deliver_at: string;
  read_at: string | null;
  is_favourite: boolean;
}

/** Notes sent to her, newest first. Scheduled notes appear once their time arrives. */
export const getNotes = cache(async (viewer: Viewer, limit = 200): Promise<Note[]> => {
  const data = await rows(
    viewer.supabase
      .from("personal_messages")
      .select("id, kind, title, body, created_at, deliver_at, message_states(read_at, is_favourite, user_id)")
      .eq("recipient_id", viewer.userId)
      .lte("deliver_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(limit),
    "your notes",
  );
  return data.map(({ message_states, ...note }) => {
    const states = Array.isArray(message_states) ? message_states : message_states ? [message_states] : [];
    const own = states.find((state) => state.user_id === viewer.userId);
    return { ...note, read_at: own?.read_at ?? null, is_favourite: own?.is_favourite ?? false };
  });
});

export async function getUnreadNotes(viewer: Viewer): Promise<Note[]> {
  return (await getNotes(viewer)).filter((note) => note.read_at === null);
}

export interface SentNote {
  id: string;
  kind: MessageKind;
  title: string | null;
  body: string;
  created_at: string;
  deliver_at: string;
  /** Its delivery time is still in the future. */
  isScheduled: boolean;
  waiting: boolean;
  /** Only present when she chose to share read receipts. */
  read_at: string | null;
}

export async function getSentNotes(viewer: Viewer, limit = 200): Promise<SentNote[]> {
  const data = await rows(
    viewer.supabase
      .from("personal_messages")
      .select("id, kind, title, body, created_at, deliver_at, recipient_id, message_states(read_at)")
      .eq("sender_id", viewer.userId)
      .order("created_at", { ascending: false })
      .limit(limit),
    "your notes",
  );
  return data.map(({ message_states, recipient_id, ...note }) => {
    const states = Array.isArray(message_states) ? message_states : message_states ? [message_states] : [];
    return {
      ...note,
      isScheduled: new Date(note.deliver_at).getTime() > Date.now(),
      waiting: recipient_id === null,
      read_at: states[0]?.read_at ?? null,
    };
  });
}

/* ---- The connection between the two accounts ---------------------------- */

const liveWorkoutSchema = z.object({
  session_id: z.string(),
  title: z.string(),
  started_at: z.string(),
  performed_on: z.string(),
  minutes: z.number(),
  sets_done: z.number(),
});
export type LiveWorkout = z.infer<typeof liveWorkoutSchema>;

/**
 * Whether she is training right now. The database only answers when she
 * switched live training sharing on, so this is null almost all the time.
 */
export async function getLiveWorkout(viewer: Viewer): Promise<LiveWorkout | null> {
  const { data, error } = await viewer.supabase.rpc("live_workout");
  if (error) throw new Error(`Could not see live training: ${error.message}`);
  return data ? liveWorkoutSchema.parse(data) : null;
}

const connectionSchema = z.object({
  permission_id: z.string(),
  partner_name: z.string(),
  linked_at: z.string(),
  shares: z.record(z.enum(SHARE_KEYS), z.boolean()),
});
export type Connection = z.infer<typeof connectionSchema>;

export const getConnection = cache(async (viewer: Viewer): Promise<Connection | null> => {
  const { data, error } = await viewer.supabase.rpc("get_connection");
  if (error) throw new Error(`Could not load your connection: ${error.message}`);
  return data ? connectionSchema.parse(data) : null;
});

const sharedSummarySchema = z.object({
  name: z.string(),
  today: z.string(),
  growth: z
    .object({
      points: z.number(),
      stage: z.enum(["seed", "sprout", "plant", "bud", "bloom"]),
      stage_from: z.number(),
      next_at: z.number().nullable().default(null),
    })
    .optional(),
  badges: z
    .array(
      z.object({
        badge_key: z.string(),
        period: z.string(),
        period_start: z.string(),
        earned_at: z.string(),
      }),
    )
    .optional(),
  workouts: z.object({ completed: z.number(), planned: z.number(), rhythm_weeks: z.number() }).nullish(),
  habits: z.object({ done: z.number(), possible: z.number() }).optional(),
  water: z.object({ goal_days: z.number(), days: z.number() }).optional(),
  nutrition: z
    .object({
      days_logged: z.number(),
      average_calories: z.number().nullable(),
      average_protein_g: z.number().nullable(),
    })
    .optional(),
  weight: z
    .object({ latest_kg: z.number(), measured_on: z.string(), start_kg: z.number().nullable() })
    .nullish(),
});
export type SharedSummary = z.infer<typeof sharedSummarySchema>;

/** Only what she switched on. The database decides, not this code. */
export async function getSharedSummary(viewer: Viewer): Promise<SharedSummary | null> {
  const { data, error } = await viewer.supabase.rpc("get_shared_summary");
  if (error) throw new Error(`Could not load the shared summary: ${error.message}`);
  return data ? sharedSummarySchema.parse(data) : null;
}

const todayActivitySchema = z.object({
  name: z.string(),
  today: z.string(),
  workout: z
    .object({
      completed: z.number(),
      titles: z.array(z.string()),
      minutes: z.number(),
      sets: z.number(),
      volume_kg: z.number(),
    })
    .optional(),
  water: z.object({ ml: z.number(), goal_ml: z.number() }).optional(),
  nutrition: z.object({ meals_logged: z.number(), calories: z.number(), protein_g: z.number() }).optional(),
  habits: z.object({ done: z.number(), possible: z.number() }).optional(),
  weight: z.object({ latest_kg: z.number(), measured_on: z.string() }).optional(),
  badges_today: z.array(z.string()).optional(),
});
export type TodayActivity = z.infer<typeof todayActivitySchema>;

/**
 * Today's totals for the switches she turned on — workouts finished, water,
 * meals logged, habits, a weigh-in today, a badge today. Never diary entries.
 * The switches she left off simply are not in the answer.
 */
export async function getTodayActivity(viewer: Viewer): Promise<TodayActivity | null> {
  const { data, error } = await viewer.supabase.rpc("today_activity");
  if (error) throw new Error(`Could not load today for her: ${error.message}`);
  return data ? todayActivitySchema.parse(data) : null;
}
