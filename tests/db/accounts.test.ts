import { randomUUID } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, type TestDb } from "./harness";

let db: TestDb;
beforeAll(async () => {
  db = await createTestDb();
});

const STARTER = {
  display_name: "Test Person",
  age: 41,
  height_cm: 170,
  start_weight_kg: 70,
  goal_weight_kg: 65,
  workplace: "Somewhere",
  gym: "A gym",
  primary_goal: "Feel strong",
  objectives: ["One", "Two"],
  training_days_target: 6,
  lunch_budget: 25.5,
};

describe("signing up", () => {
  it("is impossible without a valid invitation", async () => {
    await expect(db.signUp(null)).rejects.toThrow(/invitation is required/);
    await expect(db.signUp("AAAA-BBBB-CCCC")).rejects.toThrow(/invitation is required/);
    expect(await db.admin("select id from auth.users")).toEqual([]);
  });

  it("preloads her details, then wipes them from the invitation", async () => {
    const code = await db.invite("primary", STARTER);
    const id = await db.signUp(code.toLowerCase().replaceAll("-", " "));
    const [profile] = await db.as(
      id,
      "select role, display_name, age, height_cm::float, start_weight_kg::float, goal_weight_kg::float, objectives, training_days_target, calorie_target, lunch_budget::float, weekly_budget::float from profiles",
    );
    expect(profile).toEqual({
      role: "primary",
      display_name: "Test Person",
      age: 41,
      height_cm: 170,
      start_weight_kg: 70,
      goal_weight_kg: 65,
      objectives: ["One", "Two"],
      training_days_target: 6,
      calorie_target: 1650,
      lunch_budget: 25.5,
      weekly_budget: 539,
    });
    const [invite] = await db.admin("select starter from private.invites where claimed_by = $1", [id]);
    expect(invite.starter).toEqual({});
  });

  it("keeps neither the code nor the typed name in the sign-in records", async () => {
    const id = await db.signUp(await db.invite("supporter"), "Sam");
    expect(await db.as(id, "select display_name from profiles")).toEqual([{ display_name: "Sam" }]);
    const [records] = await db.admin(
      "select u.raw_user_meta_data as account, i.identity_data as identity from auth.users u join auth.identities i on i.user_id = u.id where u.id = $1",
      [id],
    );
    const kept = { sub: id, email: `${id}@example.com` };
    expect(records).toEqual({ account: kept, identity: kept });
  });

  it("accepts each code once, and never after it expires", async () => {
    const code = await db.invite("primary");
    await db.signUp(code);
    await expect(db.signUp(code)).rejects.toThrow(/invitation is required/);

    const late = await db.invite("primary");
    await db.admin(
      "update private.invites set expires_at = now() - interval '1 minute' where claimed_at is null",
    );
    await expect(db.signUp(late)).rejects.toThrow(/invitation is required/);
  });

  it("tells a visitor the role behind a code and nothing more", async () => {
    const code = await db.invite("supporter", { secret: "x" });
    const [ok] = await db.anon("select check_invite($1) as r", [code]);
    expect(ok.r).toEqual({ valid: true, role: "supporter" });
    const [bad] = await db.anon("select check_invite('nope') as r");
    expect(bad.r).toEqual({ valid: false, role: null });
  });

  it("creates the full starter set for her, with every reminder off", async () => {
    const id = await db.signUp(await db.invite("primary"));
    const [counts] = await db.as(
      id,
      `select
      (select count(*)::int from workout_plans) as days,
      (select count(*)::int from workout_exercises) as exercises,
      (select count(*)::int from saved_foods) as foods,
      (select count(*)::int from saved_foods where not is_approximate) as confirmed_foods,
      (select count(*)::int from habit_definitions) as habits,
      (select count(*)::int from meal_plans) as planned_meals,
      (select count(*)::int from notification_preferences where is_enabled) as reminders_on`,
    );
    expect(counts).toEqual({
      days: 7,
      exercises: 33,
      foods: 56,
      confirmed_foods: 0,
      habits: 8,
      planned_meals: 21,
      reminders_on: 0,
    });
  });

  it("keeps the starter week inside the suggested budget", async () => {
    const id = await db.signUp(await db.invite("primary"));
    const [week] = await db.as<{ total: number; dearest: number }>(
      id,
      "select sum(price_rm)::float as total, (select max(d) from (select sum(price_rm)::float as d from meal_plans group by planned_on) x) as dearest from meal_plans",
    );
    expect(week.total).toBeLessThanOrEqual(539);
    expect(week.dearest).toBeLessThanOrEqual(77);
  });

  it("gives the supporter an account without any health content", async () => {
    const id = await db.signUp(await db.invite("supporter"), "Sam");
    const [counts] = await db.as(
      id,
      "select (select count(*)::int from workout_plans) as a, (select count(*)::int from saved_foods) as b, (select count(*)::int from habit_definitions) as c",
    );
    expect(counts).toEqual({ a: 0, b: 0, c: 0 });
  });
});

describe("linking the two accounts", () => {
  it.each(["primary first", "supporter first"])("works with the %s", async (order) => {
    const pair = randomUUID();
    const herCode = await db.invite("primary", {}, pair);
    const hisCode = await db.invite("supporter", {}, pair);
    let her: string;
    let him: string;
    if (order === "primary first") {
      her = await db.signUp(herCode, "Her");
      him = await db.signUp(hisCode, "Him");
    } else {
      him = await db.signUp(hisCode, "Him");
      // A note written before she joins waits for her.
      await db.as(him, "insert into personal_messages (sender_id, body) values ($1, 'Welcome')", [him]);
      her = await db.signUp(herCode, "Her");
      expect(await db.as(her, "select body from personal_messages")).toEqual([{ body: "Welcome" }]);
    }
    const [a] = await db.as<{ c: { partner_name: string } }>(her, "select get_connection() as c");
    const [b] = await db.as<{ c: { partner_name: string } }>(him, "select get_connection() as c");
    expect([a.c.partner_name, b.c.partner_name]).toEqual(["Him", "Her"]);
  });

  it("never links people from different invitations", async () => {
    const her = await db.signUp(await db.invite("primary", {}, randomUUID()));
    await db.signUp(await db.invite("supporter", {}, randomUUID()));
    const [row] = await db.as(her, "select get_connection() as c");
    expect(row.c).toBeNull();
  });
});

describe("today's activity for her supporter", () => {
  it("shares today's totals only for the switches she turned on", async () => {
    const pair = randomUUID();
    const her = await db.signUp(await db.invite("primary", {}, pair), "Her");
    const him = await db.signUp(await db.invite("supporter", {}, pair), "Him");
    const today = "(now() at time zone 'Asia/Kuala_Lumpur')::date";
    await db.as(her, `insert into water_logs (user_id, logged_on, amount_ml) values ($1, ${today}, 750)`, [
      her,
    ]);
    await db.as(
      her,
      `insert into body_measurements (user_id, measured_on, weight_kg) values ($1, ${today}, 61.5)`,
      [her],
    );

    type Today = {
      name: string;
      today: string;
      workout?: { completed: number; titles: string[]; minutes: number; sets: number; volume_kg: number };
      water?: { ml: number; goal_ml: number };
      nutrition?: unknown;
      habits?: unknown;
      weight?: { latest_kg: number; measured_on: string };
    };
    const see = async (who: string): Promise<Today | null> => {
      const [row] = await db.as<{ a: Today | null }>(who, "select today_activity() as a");
      return row.a;
    };

    // Every switch off: her name and the date, and nothing she did.
    const off = await see(him);
    expect(off && Object.keys(off).sort()).toEqual(["name", "today"]);

    await db.as(
      her,
      "update user_permissions set share_workouts = true, share_water = true, share_weight = true where owner_id = $1",
      [her],
    );
    const on = await see(him);
    expect(on?.workout).toEqual({ completed: 0, titles: [], minutes: 0, sets: 0, volume_kg: 0 });
    expect(on?.water?.ml).toBe(750);
    expect(Number(on?.weight?.latest_kg)).toBe(61.5);
    expect(on).not.toHaveProperty("nutrition");
    expect(on).not.toHaveProperty("habits");

    // Someone she is not connected to sees nothing at all.
    const stranger = await db.signUp(await db.invite("supporter"), "Stranger");
    expect(await see(stranger)).toBeNull();
  });
});

describe("gentle limits", () => {
  it("refuses crash-diet targets", async () => {
    const id = await db.signUp(await db.invite("primary"));
    await expect(db.as(id, "update profiles set calorie_target = 900")).rejects.toThrow(/check constraint/);
    await db.as(id, "update profiles set calorie_target = 1700");
  });

  it("refuses an unknown time zone", async () => {
    const id = await db.signUp(await db.invite("primary"));
    await expect(db.as(id, "update profiles set timezone = 'Mars/Olympus'")).rejects.toThrow(
      /Unknown time zone/,
    );
    await db.as(id, "update profiles set timezone = 'Europe/London'");
  });
});

describe("leaving", () => {
  it("removes everything once the photos are gone", async () => {
    const id = await db.signUp(await db.invite("primary"));
    await db.as(id, "insert into storage.objects (bucket_id, name) values ('progress-photos', $1)", [
      `${id}/a.jpg`,
    ]);
    await expect(db.as(id, "select delete_my_account()")).rejects.toThrow(/Photos must be removed/);
    await db.admin("select set_config('storage.allow_delete_query', 'true', true)");
    await db.raw.exec(
      "set storage.allow_delete_query = 'true'; delete from storage.objects; reset storage.allow_delete_query;",
    );
    await db.as(id, "select delete_my_account()");
    const [left] = await db.admin(
      "select (select count(*)::int from profiles where id = $1) as p, (select count(*)::int from saved_foods where user_id = $1) as f, (select count(*)::int from auth.users where id = $1) as u",
      [id],
    );
    expect(left).toEqual({ p: 0, f: 0, u: 0 });
  });
});
