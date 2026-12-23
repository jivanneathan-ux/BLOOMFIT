import { beforeEach, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./harness";

let db: TestDb;
let her: string;
beforeAll(async () => {
  db = await createTestDb();
});
beforeEach(async () => {
  her = await db.signUp(await db.invite("primary"));
});

const today = "private.local_today(auth.uid())";
const monday = `date_trunc('week', ${today})::date`;
type Rewards = {
  earned: { badge_key: string }[];
  growth: { points: number; stage: string; next_at: number | null };
};
const refresh = async () => (await db.as<{ r: Rewards }>(her, "select refresh_rewards() as r"))[0].r;
const workout = (day: string) =>
  db.as(
    her,
    `insert into workout_logs (user_id, title, performed_on, status, completed_at, duration_seconds) values ($1, 'Session', ${day}, 'completed', now(), 1800)`,
    [her],
  );

describe("daily totals", () => {
  it("multiplies servings and keeps days without entries at zero", async () => {
    await db.as(
      her,
      `insert into food_entries (user_id, logged_on, meal_type, name, servings, calories, protein_g, carbs_g, fat_g, price_rm) values
      ($1, ${today}, 'lunch', 'Bowl', 1.5, 400, 30, 40, 10, 20),
      ($1, ${today}, 'snack', 'Apple', 1, 95, 0.5, 25, 0.3, null)`,
      [her],
    );
    const [row] = await db.as(
      her,
      `select calories::float, protein_g::float, spent_rm::float, food_entries, meals_logged from daily_summary(${today}, ${today})`,
    );
    expect(row).toEqual({ calories: 695, protein_g: 45.5, spent_rm: 30, food_entries: 2, meals_logged: 2 });
    const [empty] = await db.as(
      her,
      `select calories::float, water_ml, habits_done from daily_summary(${today} - 1, ${today} - 1)`,
    );
    expect(empty).toEqual({ calories: 0, water_ml: 0, habits_done: 0 });
  });
});

describe("flower growth", () => {
  it("starts as a seed and only ever grows", async () => {
    let last = (await refresh()).growth.points;
    expect(last).toBe(0);
    const steps = [
      () =>
        db.as(her, `insert into water_logs (user_id, logged_on, amount_ml) values ($1, ${today}, 2000)`, [
          her,
        ]),
      () =>
        db.as(
          her,
          `insert into food_entries (user_id, logged_on, meal_type, name, calories, protein_g) values ($1, ${today}, 'dinner', 'Fish', 400, 110)`,
          [her],
        ),
      () =>
        db.as(
          her,
          `insert into habit_logs (user_id, habit_id, logged_on) select $1, id, ${today} from habit_definitions`,
          [her],
        ),
      () => workout(today),
    ];
    for (const step of steps) {
      await step();
      const { points } = (await refresh()).growth;
      expect(points).toBeGreaterThan(last);
      last = points;
    }
  });

  it("does not take points away for eating above target", async () => {
    await db.as(
      her,
      `insert into food_entries (user_id, logged_on, meal_type, name, calories, protein_g) values ($1, ${today}, 'dinner', 'Feast', 4000, 120)`,
      [her],
    );
    const { points } = (await refresh()).growth;
    await db.as(
      her,
      `insert into food_entries (user_id, logged_on, meal_type, name, calories) values ($1, ${today}, 'dinner', 'Cake', 900)`,
      [her],
    );
    expect((await refresh()).growth.points).toBeGreaterThanOrEqual(points);
  });

  it("returns one flower per month", async () => {
    const rows = await db.as(her, "select stage from garden(6)");
    expect(rows).toHaveLength(6);
    expect(rows.every((r) => r.stage === "seed")).toBe(true);
  });
});

describe("badges", () => {
  it("are celebrated once", async () => {
    await workout(today);
    const first = (await refresh()).earned.map((b) => b.badge_key);
    expect(first).toContain("first_workout");
    expect(first).toContain("week_first_petal");
    expect((await refresh()).earned).toEqual([]);
  });

  it("notice a new best lift, but not the very first one", async () => {
    const set = (day: string, kg: number) =>
      db.as(
        her,
        `with l as (
        insert into workout_logs (user_id, title, performed_on, status, completed_at) values ($1, 'Legs', ${day}, 'completed', now()) returning id)
      insert into workout_set_logs (user_id, workout_log_id, exercise_key, exercise_name, set_number, reps, weight_kg, performed_on)
      select $1, id, 'leg-press', 'Leg press', 1, 10, $2, ${day} from l`,
        [her, kg],
      );
    await set(`${today} - 14`, 40);
    expect((await refresh()).earned.map((b) => b.badge_key)).not.toContain("week_new_best");
    await set(today, 45);
    expect((await refresh()).earned.map((b) => b.badge_key)).toContain("week_new_best");
  });
});

describe("workout rhythm", () => {
  const rhythm = async () => (await db.as(her, "select * from workout_rhythm()"))[0];

  it("counts weeks, so rest days and a quiet start to this week never break it", async () => {
    for (const weeksAgo of [1, 2, 3]) {
      for (const day of [0, 2, 4]) await workout(`${monday} - ${weeksAgo * 7} + ${day}`);
    }
    expect(await rhythm()).toEqual({ current_weeks: 3, best_weeks: 3, weekly_minimum: 3 });
  });

  it("remembers the best run after a break", async () => {
    for (const weeksAgo of [6, 7]) {
      for (const day of [0, 2, 4]) await workout(`${monday} - ${weeksAgo * 7} + ${day}`);
    }
    expect(await rhythm()).toEqual({ current_weeks: 0, best_weeks: 2, weekly_minimum: 3 });
  });
});

describe("exercise history", () => {
  const session = async (day: string, rows: string) =>
    db.as(
      her,
      `with l as (
        insert into workout_logs (user_id, title, performed_on, status, completed_at) values ($1, 'Session', ${day}, 'completed', now()) returning id)
      insert into workout_set_logs (user_id, workout_log_id, exercise_position, exercise_key, exercise_name, kind, set_number, reps, weight_kg, duration_seconds, performed_on)
      select $1, l.id, dense_rank() over (order by v.k), v.k, v.k, v.kind::public.exercise_kind, v.n::smallint, v.r::smallint, v.w::numeric, v.d::integer, ${day} from l, (values ${rows}) as v (k, kind, n, r, w, d)`,
      [her],
    );

  beforeEach(async () => {
    await session(
      `${today} - 7`,
      "('leg-press','strength',1,12,40.0,null::int), ('leg-press','strength',2,10,45,null), ('assisted-pull-up','assisted',1,10,30,null), ('plank','timed',1,null,null,30)",
    );
    await session(
      `${today} - 1`,
      "('leg-press','strength',1,12,42.5,null::int), ('assisted-pull-up','assisted',1,10,25,null), ('plank','timed',1,null,null,45)",
    );
  });

  it("finds the best result for each kind of exercise", async () => {
    const rows = await db.as(
      her,
      "select exercise_key, best_weight_kg::float, best_weight_reps, best_duration_seconds, sessions from personal_records() order by exercise_key",
    );
    expect(rows).toEqual([
      {
        exercise_key: "assisted-pull-up",
        best_weight_kg: 25,
        best_weight_reps: 10,
        best_duration_seconds: null,
        sessions: 2,
      },
      {
        exercise_key: "leg-press",
        best_weight_kg: 45,
        best_weight_reps: 10,
        best_duration_seconds: null,
        sessions: 2,
      },
      {
        exercise_key: "plank",
        best_weight_kg: null,
        best_weight_reps: null,
        best_duration_seconds: 45,
        sessions: 2,
      },
    ]);
  });

  it("returns only the latest session as 'last time'", async () => {
    const rows = await db.as(
      her,
      "select set_number, reps, weight_kg::float from last_performance(array['leg-press'])",
    );
    expect(rows).toEqual([{ set_number: 1, reps: 12, weight_kg: 42.5 }]);
  });

  it("groups habit days", async () => {
    await db.as(
      her,
      `insert into habit_logs (user_id, habit_id, logged_on) select $1, id, ${today} - n from (select id from habit_definitions order by position limit 1) h, generate_series(0, 2) n`,
      [her],
    );
    const rows = await db.as<{ n: number }>(
      her,
      `select cardinality(days) as n from habit_history(${today} - 6, ${today})`,
    );
    expect(rows).toEqual([{ n: 3 }]);
  });
});

describe("meal planner helpers", () => {
  it("fills only the gaps", async () => {
    const [{ n }] = await db.as<{ n: number }>(her, `select fill_meal_week(${monday}) as n`);
    expect(n).toBe(0);
    await db.as(her, `delete from meal_plans where planned_on = ${monday} and meal_type = 'lunch'`);
    const [{ n: again }] = await db.as<{ n: number }>(her, `select fill_meal_week(${monday}) as n`);
    expect(again).toBe(1);
  });

  it("copies a week without overwriting what is already there", async () => {
    await db.as(
      her,
      `insert into meal_plans (user_id, planned_on, meal_type, name) values ($1, ${monday} + 7, 'lunch', 'Lunch with friends')`,
      [her],
    );
    const [{ n }] = await db.as<{ n: number }>(her, `select copy_meal_week(${monday}, ${monday} + 7) as n`);
    expect(n).toBe(20);
    const rows = await db.as(
      her,
      `select name from meal_plans where planned_on = ${monday} + 7 and meal_type = 'lunch'`,
    );
    expect(rows).toEqual([{ name: "Lunch with friends" }]);
  });
});

describe("reminders", () => {
  const enable = (kind: string, minutesAgo: number) =>
    db.as(
      her,
      `update notification_preferences set is_enabled = true, times = array[((now() at time zone 'Asia/Kuala_Lumpur') - make_interval(mins => $2))::time] where kind = $1::reminder_kind`,
      [kind, minutesAgo],
    );
  const claim = () =>
    db.service<{ kind: string; user_id: string }>(
      "select kind, user_id from claim_due_reminders() where user_id = $1",
      [her],
    );

  it("needs both a switched-on reminder and a registered device", async () => {
    await enable("breakfast", 2);
    expect(await claim()).toEqual([]);
    await db.as(her, "select register_push_device($1, 'k', 'a', 'test')", [`https://push.example/${her}`]);
    expect(await claim()).toEqual([{ kind: "breakfast", user_id: her }]);
    expect(await claim(), "only once").toEqual([]);
  });

  it("stays quiet when the thing is already done or the moment has passed", async () => {
    await db.as(her, "select register_push_device($1, 'k', 'a', 'test')", [`https://push.example/${her}`]);
    await db.as(
      her,
      `insert into food_entries (user_id, logged_on, meal_type, name) values ($1, ${today}, 'lunch', 'Soup')`,
      [her],
    );
    await enable("lunch", 1);
    await enable("dinner", 90);
    expect(await claim()).toEqual([]);
  });
});
