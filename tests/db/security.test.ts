import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./harness";

let db: TestDb;
let her: string;
let him: string;
let stranger: string;
let noteId: string;

const today = "private.local_today(auth.uid())";

/** Every table that holds something personal. */
const PRIVATE_TABLES = [
  "saved_foods",
  "food_entries",
  "meal_plans",
  "workout_plans",
  "workout_exercises",
  "workout_logs",
  "workout_set_logs",
  "body_measurements",
  "progress_photos",
  "water_logs",
  "habit_definitions",
  "habit_logs",
  "notification_preferences",
  "workout_care_reminders",
  "achievements",
  "push_subscriptions",
];

beforeAll(async () => {
  db = await createTestDb();
  const pair = randomUUID();
  const herCode = await db.invite(
    "primary",
    { display_name: "Test Person", age: 40, start_weight_kg: 70 },
    pair,
  );
  const hisCode = await db.invite("supporter", {}, pair);
  her = await db.signUp(herCode);
  him = await db.signUp(hisCode, "Sam");
  stranger = await db.signUp(await db.invite("primary"), "Stranger");

  // Give her at least one row everywhere so "no rows" really means "not allowed".
  await db.as(
    her,
    `insert into food_entries (user_id, logged_on, meal_type, name, calories) values ($1, ${today}, 'lunch', 'Soup', 300)`,
    [her],
  );
  await db.as(her, `insert into water_logs (user_id, logged_on, amount_ml) values ($1, ${today}, 250)`, [
    her,
  ]);
  await db.as(
    her,
    `insert into body_measurements (user_id, measured_on, weight_kg, waist_cm) values ($1, ${today}, 69.5, 75)`,
    [her],
  );
  await db.as(
    her,
    `insert into progress_photos (user_id, taken_on, storage_path, mime_type, size_bytes) values ($1::uuid, ${today}, $1::uuid::text || '/a.jpg', 'image/jpeg', 1000)`,
    [her],
  );
  await db.as(
    her,
    `insert into habit_logs (user_id, habit_id, logged_on) select $1, id, ${today} from habit_definitions limit 1`,
    [her],
  );
  await db.as(
    her,
    `insert into workout_logs (id, user_id, title, performed_on, status, completed_at) values (gen_random_uuid(), $1, 'Legs', ${today}, 'completed', now())`,
    [her],
  );
  await db.as(
    her,
    `insert into workout_set_logs (user_id, workout_log_id, exercise_key, exercise_name, set_number, reps, weight_kg, performed_on) select $1, id, 'leg-press', 'Leg press', 1, 12, 40, ${today} from workout_logs limit 1`,
    [her],
  );
  await db.as(
    her,
    "insert into workout_care_reminders (user_id, workout_log_id, step, due_at) select $1, id, 'shower', now() from workout_logs where user_id = $1 limit 1",
    [her],
  );
  await db.as(her, "select register_push_device('https://push.example/1', 'key', 'auth', 'test')");
  await db.as(her, "select refresh_rewards()");
  await db.as(
    him,
    "insert into personal_messages (sender_id, recipient_id, body) values ($1, $2, 'Proud of you')",
    [him, her],
  );
  [{ id: noteId }] = await db.as<{ id: string }>(her, "select id from personal_messages");
});

describe("defaults that must never slip", () => {
  it("has row level security on every table", async () => {
    const rows = await db.admin(
      "select relname from pg_class where relnamespace in ('public'::regnamespace, 'private'::regnamespace) and relkind = 'r' and not relrowsecurity",
    );
    expect(rows).toEqual([]);
  });

  it("gives visitors no table access at all", async () => {
    const rows = await db.admin(
      "select table_name, privilege_type from information_schema.role_table_grants where grantee = 'anon' and table_schema in ('public', 'private')",
    );
    expect(rows).toEqual([]);
    await expect(db.anon("select * from profiles")).rejects.toThrow(/permission denied/);
    await expect(db.anon("select * from food_entries")).rejects.toThrow(/permission denied/);
  });

  it("lets visitors call exactly one function", async () => {
    const rows = await db.admin<{ name: string }>(`
      select p.proname as name from pg_proc p
      where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
        and has_function_privilege('anon', p.oid, 'execute')`);
    expect(rows.map((r) => r.name)).toEqual(["check_invite"]);
  });

  it("pins the search path of every function", async () => {
    const rows = await db.admin(`
      select proname from pg_proc
      where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
        and not coalesce(proconfig::text like '%search_path=%', false)`);
    expect(rows).toEqual([]);
  });

  it("gives every table a UUID key and both timestamps", async () => {
    const rows = await db.admin(`
      select c.relname from pg_class c
      where c.relnamespace = 'public'::regnamespace and c.relkind = 'r'
        and (select count(*) from information_schema.columns k
             where k.table_schema = 'public' and k.table_name = c.relname
               and ((k.column_name = 'id' and k.data_type = 'uuid') or k.column_name in ('created_at', 'updated_at'))) <> 3`);
    expect(rows).toEqual([]);
  });

  it("indexes every foreign key", async () => {
    const rows = await db.admin(`
      select c.conrelid::regclass::text as table_name, c.conname from pg_constraint c
      where c.contype = 'f' and c.connamespace in ('public'::regnamespace, 'private'::regnamespace)
        and not exists (
          select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1]
        )`);
    expect(rows).toEqual([]);
  });

  it("keeps the photo buckets private", async () => {
    const rows = await db.admin("select id, public from storage.buckets order by id");
    expect(rows).toEqual([
      { id: "profile-photos", public: false },
      { id: "progress-photos", public: false },
    ]);
  });
});

describe("her data stays hers", () => {
  it.each(PRIVATE_TABLES)("%s is readable by her only", async (table) => {
    const mine = await db.as<{ n: number }>(her, `select count(*)::int as n from ${table}`);
    expect(mine[0].n, `${table} should have a row to protect`).toBeGreaterThan(0);
    for (const other of [him, stranger]) {
      const theirs = await db.as<{ n: number }>(
        other,
        `select count(*)::int as n from ${table} where user_id = $1`,
        [her],
      );
      expect(theirs[0].n).toBe(0);
    }
  });

  it("hides her profile from the supporter", async () => {
    const rows = await db.as<{ id: string }>(him, "select id from profiles");
    expect(rows).toEqual([{ id: him }]);
  });

  it("ignores edits and deletes from anyone else", async () => {
    for (const other of [him, stranger]) {
      expect(
        await db.as(other, "update body_measurements set weight_kg = 99 where user_id = $1 returning id", [
          her,
        ]),
      ).toEqual([]);
      expect(await db.as(other, "delete from food_entries where user_id = $1 returning id", [her])).toEqual(
        [],
      );
      expect(
        await db.as(other, "update profiles set display_name = 'Hacked' where id = $1 returning id", [her]),
      ).toEqual([]);
    }
  });

  it("refuses rows written in someone else's name", async () => {
    await expect(
      db.as(him, `insert into water_logs (user_id, logged_on, amount_ml) values ($1, ${today}, 250)`, [her]),
    ).rejects.toThrow(/row-level security/);
    await expect(db.as(her, "update water_logs set user_id = $1", [stranger])).rejects.toThrow(
      /row-level security/,
    );
  });

  it("cannot attach a row to another person's food, plan or habit", async () => {
    const [food] = await db.as<{ id: string }>(her, "select id from saved_foods limit 1");
    await expect(
      db.as(
        stranger,
        `insert into food_entries (user_id, logged_on, meal_type, name, saved_food_id) values ($1, ${today}, 'lunch', 'x', $2)`,
        [stranger, food.id],
      ),
    ).rejects.toThrow(/foreign key/);
    const [habit] = await db.as<{ id: string }>(her, "select id from habit_definitions limit 1");
    await expect(
      db.as(stranger, `insert into habit_logs (user_id, habit_id, logged_on) values ($1, $2, ${today})`, [
        stranger,
        habit.id,
      ]),
    ).rejects.toThrow(/foreign key/);
  });

  it("never lets anyone change their own role or award themselves a badge", async () => {
    await expect(db.as(him, "update profiles set role = 'primary'")).rejects.toThrow(/permission denied/);
    await expect(
      db.as(
        her,
        "insert into achievements (user_id, badge_key, period, period_start) values ($1, 'month_bloom', 'month', '2026-01-01')",
        [her],
      ),
    ).rejects.toThrow(/permission denied/);
  });

  it("keeps invitations and the reminder job out of reach", async () => {
    await expect(db.as(her, "select * from private.invites")).rejects.toThrow(/permission denied/);
    await expect(db.as(her, "select private.create_invite('primary')")).rejects.toThrow(/permission denied/);
    await expect(db.as(her, "select * from claim_due_reminders()")).rejects.toThrow(/permission denied/);
    await expect(db.as(her, "select private.link_accounts($1, $2)", [stranger, her])).rejects.toThrow(
      /permission denied/,
    );
  });

  it("cannot summarise someone else's days through a helper", async () => {
    const rows = await db.as<{ total: string }>(
      him,
      `select coalesce(sum(calories), 0)::int as total from private.daily_rows($1, ${today}, ${today})`,
      [her],
    );
    expect(rows[0].total).toBe(0);
  });
});

describe("photos", () => {
  const add = (who: string, bucket: string, name: string) =>
    db.as(who, "insert into storage.objects (bucket_id, name) values ($1, $2) returning id", [bucket, name]);

  it("accepts images in her own folder only", async () => {
    expect(await add(her, "progress-photos", `${her}/front.jpg`)).toHaveLength(1);
    await expect(add(him, "progress-photos", `${her}/x.jpg`)).rejects.toThrow(/row-level security/);
    await expect(add(her, "progress-photos", "loose.jpg")).rejects.toThrow(/row-level security/);
    await expect(add(her, "progress-photos", `${her}/page.html`)).rejects.toThrow(/row-level security/);
  });

  it("shows them to nobody else", async () => {
    expect(await db.as(her, "select id from storage.objects")).toHaveLength(1);
    expect(await db.as(him, "select id from storage.objects")).toEqual([]);
    expect(await db.anon("select id from storage.objects")).toEqual([]);
  });

  it("refuses a photo record that points into another folder", async () => {
    await expect(
      db.as(
        stranger,
        `insert into progress_photos (user_id, taken_on, storage_path, mime_type, size_bytes) values ($1, ${today}, $2, 'image/jpeg', 10)`,
        [stranger, `${her}/front.jpg`],
      ),
    ).rejects.toThrow(/check constraint/);
  });
});

describe("what the supporter can see", () => {
  const shared = async () =>
    (await db.as<{ s: Record<string, unknown> }>(him, "select get_shared_summary() as s"))[0].s;

  it("starts with everything switched off", async () => {
    const summary = await shared();
    expect(Object.keys(summary).sort()).toEqual(["name", "today"]);
  });

  it("cannot be widened by the supporter", async () => {
    expect(await db.as(him, "update user_permissions set share_weight = true returning id")).toEqual([]);
    expect(Object.keys(await shared())).not.toContain("weight");
  });

  it("follows her switches one by one", async () => {
    await db.as(her, "update user_permissions set share_workouts = true");
    expect(await shared()).toMatchObject({ workouts: { completed: 1, planned: 6 } });
    expect(Object.keys(await shared()).sort()).toEqual(["name", "today", "workouts"]);

    await db.as(her, "update user_permissions set share_workouts = false, share_achievements = true");
    const now = await shared();
    expect(Object.keys(now).sort()).toEqual(["badges", "growth", "name", "today"]);
    await db.as(her, "update user_permissions set share_achievements = false");
  });

  it("only shows live training when she switches it on", async () => {
    const live = async (who: string) =>
      (await db.as<{ l: Record<string, unknown> | null }>(who, "select live_workout() as l"))[0].l;
    expect(await live(him)).toBeNull();

    await db.as(her, "update user_permissions set share_live_workout = true");
    const [{ id }] = await db.as<{ id: string }>(
      her,
      "insert into workout_logs (user_id, title, performed_on, status) values ($1, 'Live test', current_date, 'in_progress') returning id",
      [her],
    );
    await db.as(
      her,
      "insert into workout_set_logs (user_id, workout_log_id, exercise_key, exercise_name, set_number, performed_on) values ($1, $2, 'leg-press', 'Leg press', 1, current_date)",
      [her, id],
    );
    expect(await live(him)).toMatchObject({ title: "Live test", sets_done: 1 });
    expect(await live(stranger)).toBeNull();

    await db.as(her, "update user_permissions set share_live_workout = false");
    expect(await live(him)).toBeNull();
    await db.as(her, "delete from workout_logs where id = $1", [id]);
  });

  it("keeps her aftercare steps hers alone, even from him", async () => {
    const [{ id }] = await db.as<{ id: string }>(
      her,
      "insert into workout_logs (user_id, title, performed_on, status, completed_at) values ($1, 'Care test', current_date, 'completed', now()) returning id",
      [her],
    );
    await db.as(
      her,
      "insert into workout_care_reminders (user_id, workout_log_id, step, due_at) values ($1, $2, 'eat', now() + interval '30 minutes')",
      [her, id],
    );
    const stepsFor = async (who: string) =>
      db.as(who, "select step, done_at from workout_care_reminders where workout_log_id = $1", [id]);
    expect(await stepsFor(her)).toEqual([{ step: "eat", done_at: null }]);
    expect(await stepsFor(him)).toEqual([]);
    expect(await stepsFor(stranger)).toEqual([]);

    await db.as(him, "update workout_care_reminders set done_at = now() where workout_log_id = $1", [id]);
    expect(await stepsFor(her)).toEqual([{ step: "eat", done_at: null }]);

    await db.as(her, "delete from workout_logs where id = $1", [id]);
  });

  it("gives an unlinked person nothing", async () => {
    const [row] = await db.as<{ s: unknown }>(stranger, "select get_shared_summary() as s");
    expect(row.s).toBeNull();
  });
});

describe("notes", () => {
  it("are visible to the two of them only", async () => {
    expect(await db.as(her, "select id from personal_messages")).toHaveLength(1);
    expect(await db.as(him, "select id from personal_messages")).toHaveLength(1);
    expect(await db.as(stranger, "select id from personal_messages")).toEqual([]);
  });

  it("can only be written by her own supporter, in his own name", async () => {
    await expect(
      db.as(stranger, "insert into personal_messages (sender_id, recipient_id, body) values ($1, $2, 'hi')", [
        stranger,
        her,
      ]),
    ).rejects.toThrow(/row-level security/);
    await expect(
      db.as(him, "insert into personal_messages (sender_id, recipient_id, body) values ($1, $2, 'hi')", [
        him,
        stranger,
      ]),
    ).rejects.toThrow(/row-level security/);
    await expect(
      db.as(him, "insert into personal_messages (sender_id, recipient_id, body) values ($1, $2, 'hi')", [
        stranger,
        her,
      ]),
    ).rejects.toThrow(/row-level security/);
  });

  it("cannot be rewritten after sending", async () => {
    await expect(db.as(him, "update personal_messages set body = 'changed'")).rejects.toThrow(
      /permission denied/,
    );
  });

  it("keeps 'read' and 'saved' private until she shares receipts", async () => {
    await db.as(
      her,
      "insert into message_states (message_id, user_id, read_at, is_favourite) values ($1, $2, now(), true)",
      [noteId, her],
    );
    expect(await db.as(him, "select * from message_states")).toEqual([]);
    await db.as(her, "update user_permissions set share_read_receipts = true");
    expect(await db.as(him, "select id from message_states")).toHaveLength(1);
    await db.as(her, "update user_permissions set share_read_receipts = false");
  });

  it("never hints whether a note was read, not even through an error message", async () => {
    // She has already read this one. The sender must get the same answer as for an unread note.
    await db.as(
      him,
      "insert into personal_messages (sender_id, recipient_id, body) values ($1, $2, 'Second')",
      [him, her],
    );
    const [unread] = await db.as<{ id: string }>(
      him,
      "select id from personal_messages where body = 'Second'",
    );
    const probe = (id: string, who: string) =>
      db
        .as(who, "insert into message_states (message_id, user_id, read_at) values ($1, $2, now())", [
          id,
          who,
        ])
        .then(
          () => "accepted",
          (error: Error) => error.message,
        );
    for (const who of [him, stranger]) {
      expect(await probe(noteId, who)).toMatch(/foreign key/);
      expect(await probe(noteId, who)).toBe(await probe(unread.id, who));
    }
  });
});

describe("ending the connection", () => {
  it("stops all sharing at once and closes the letterbox", async () => {
    await db.as(her, "update user_permissions set share_weight = true, share_nutrition = true");
    await db.as(her, "select disconnect_partner()");
    const [row] = await db.as<{ s: unknown }>(him, "select get_shared_summary() as s");
    expect(row.s).toBeNull();
    await expect(
      db.as(him, "insert into personal_messages (sender_id, recipient_id, body) values ($1, $2, 'hello?')", [
        him,
        her,
      ]),
    ).rejects.toThrow(/row-level security/);
  });

  it("starts again with every switch off after reconnecting", async () => {
    const [{ code }] = await db.as<{ code: string }>(her, "select create_supporter_invite() as code");
    const [{ ok }] = await db.as<{ ok: boolean }>(him, "select accept_supporter_invite($1) as ok", [code]);
    expect(ok).toBe(true);
    const [{ c }] = await db.as<{ c: { partner_name: string; shares: Record<string, boolean> } }>(
      her,
      "select get_connection() as c",
    );
    expect(c.partner_name).toBe("Sam");
    expect(Object.values(c.shares).every((on) => on === false)).toBe(true);
  });
});
