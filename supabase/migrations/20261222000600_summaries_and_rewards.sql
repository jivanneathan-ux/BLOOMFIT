-- BLOOMFIT 06: daily summaries, flower growth, badges and the supporter's view
--
-- Functions that take p_user run as the caller, so RLS decides what they can see.
-- The only exception is get_shared_summary(), which checks her sharing switches
-- itself and returns totals only, never rows.

create or replace function private.daily_rows(p_user uuid, p_from date, p_to date)
returns table (
  day date,
  calories numeric,
  protein_g numeric,
  carbs_g numeric,
  fat_g numeric,
  spent_rm numeric,
  food_entries integer,
  meals_logged integer,
  water_ml integer,
  workouts_completed integer,
  workout_seconds integer,
  habits_done integer,
  recovery_done integer
)
language sql
stable
set search_path = ''
as $$
  with days as (
    select p_from + n as day
    from generate_series(0, least(greatest(p_to - p_from, 0), 400)) as n
  ),
  food as (
    select f.logged_on as day,
           sum(f.total_calories) as calories,
           sum(f.total_protein_g) as protein_g,
           sum(f.total_carbs_g) as carbs_g,
           sum(f.total_fat_g) as fat_g,
           sum(coalesce(f.price_rm, 0) * f.servings) as spent_rm,
           count(*)::integer as entries,
           count(distinct f.meal_type)::integer as meals
    from public.food_entries f
    where f.user_id = p_user and f.logged_on between p_from and p_to
    group by f.logged_on
  ),
  water as (
    select w.logged_on as day, sum(w.amount_ml)::integer as ml
    from public.water_logs w
    where w.user_id = p_user and w.logged_on between p_from and p_to
    group by w.logged_on
  ),
  workouts as (
    select l.performed_on as day,
           count(*)::integer as completed,
           coalesce(sum(l.duration_seconds), 0)::integer as seconds
    from public.workout_logs l
    where l.user_id = p_user and l.status = 'completed' and l.performed_on between p_from and p_to
    group by l.performed_on
  ),
  habits as (
    select h.logged_on as day,
           count(*)::integer as done,
           count(*) filter (where d.category = 'recover')::integer as recovery
    from public.habit_logs h
    join public.habit_definitions d on d.id = h.habit_id
    where h.user_id = p_user and h.logged_on between p_from and p_to
    group by h.logged_on
  )
  select d.day,
         coalesce(f.calories, 0), coalesce(f.protein_g, 0), coalesce(f.carbs_g, 0), coalesce(f.fat_g, 0),
         round(coalesce(f.spent_rm, 0), 2), coalesce(f.entries, 0), coalesce(f.meals, 0),
         coalesce(w.ml, 0),
         coalesce(o.completed, 0), coalesce(o.seconds, 0),
         coalesce(h.done, 0), coalesce(h.recovery, 0)
  from days d
  left join food f on f.day = d.day
  left join water w on w.day = d.day
  left join workouts o on o.day = d.day
  left join habits h on h.day = d.day
  order by d.day;
$$;

create or replace function public.daily_summary(p_from date, p_to date)
returns table (
  day date,
  calories numeric,
  protein_g numeric,
  carbs_g numeric,
  fat_g numeric,
  spent_rm numeric,
  food_entries integer,
  meals_logged integer,
  water_ml integer,
  workouts_completed integer,
  workout_seconds integer,
  habits_done integer,
  recovery_done integer
)
language sql
stable
set search_path = ''
as $$
  select * from private.daily_rows((select auth.uid()), p_from, p_to);
$$;

-- ---------------------------------------------------------------------------
-- Flower growth. Points are only ever added: there is no penalty for a quiet day.
-- ---------------------------------------------------------------------------
create or replace function private.daily_points(p_user uuid, p_from date, p_to date)
returns table (day date, points integer, workouts integer, is_active boolean)
language sql
stable
set search_path = ''
as $$
  select d.day,
         (
           least(d.workouts_completed, 2) * 12
           + least(d.meals_logged, 3) * 2
           + case when d.protein_g >= p.protein_target_g * 0.9 then 4 else 0 end
           + case
               when d.water_ml >= p.water_target_ml then 4
               when d.water_ml * 2 >= p.water_target_ml then 2
               else 0
             end
           + least(d.habits_done, 10)
           + least(d.recovery_done, 3)
         )::integer,
         d.workouts_completed,
         (d.workouts_completed > 0 or d.food_entries > 0 or d.water_ml > 0 or d.habits_done > 0)
  from private.daily_rows(p_user, p_from, p_to) d
  cross join public.profiles p
  where p.id = p_user;
$$;

create or replace function private.stage_starts_at(p_stage public.growth_stage)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_stage
    when 'seed' then 0
    when 'sprout' then 15
    when 'plant' then 90
    when 'bud' then 210
    when 'bloom' then 360
  end;
$$;

create or replace function private.growth_stage(p_points integer)
returns public.growth_stage
language sql
immutable
set search_path = ''
as $$
  select case
    when p_points >= 360 then 'bloom'
    when p_points >= 210 then 'bud'
    when p_points >= 90 then 'plant'
    when p_points >= 15 then 'sprout'
    else 'seed'
  end::public.growth_stage;
$$;

create or replace function private.growth_json(p_points integer)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'points', p_points,
    'stage', private.growth_stage(p_points),
    'stage_from', private.stage_starts_at(private.growth_stage(p_points)),
    'next_at', case private.growth_stage(p_points)
      when 'seed' then private.stage_starts_at('sprout')
      when 'sprout' then private.stage_starts_at('plant')
      when 'plant' then private.stage_starts_at('bud')
      when 'bud' then private.stage_starts_at('bloom')
    end
  );
$$;

-- One flower per month, newest first.
create or replace function public.garden(p_months integer default 12)
returns table (month date, points integer, stage public.growth_stage, workouts integer, active_days integer)
language sql
stable
set search_path = ''
as $$
  with bounds as (
    select private.local_today((select auth.uid())) as today,
           least(greatest(coalesce(p_months, 12), 1), 12) as months
  ),
  spans as (
    select (date_trunc('month', b.today) - make_interval(months => n))::date as month, b.today, b.months
    from bounds b, generate_series(0, b.months - 1) as n
  ),
  daily as (
    select p.*
    from bounds b,
         lateral private.daily_points(
           (select auth.uid()),
           (date_trunc('month', b.today) - make_interval(months => b.months - 1))::date,
           b.today
         ) p
  )
  select s.month,
         coalesce(sum(d.points), 0)::integer,
         private.growth_stage(coalesce(sum(d.points), 0)::integer),
         coalesce(sum(d.workouts), 0)::integer,
         (count(*) filter (where d.is_active))::integer
  from spans s
  left join daily d on date_trunc('month', d.day)::date = s.month
  group by s.month
  order by s.month desc;
$$;

-- ---------------------------------------------------------------------------
-- Workout rhythm: consecutive weeks with enough sessions. It is counted in weeks
-- on purpose, so rest days never break it.
-- ---------------------------------------------------------------------------
create or replace function private.rhythm(p_user uuid, p_today date)
returns table (current_weeks integer, best_weeks integer, weekly_minimum integer)
language sql
stable
set search_path = ''
as $$
  with me as (
    select least(3, greatest(p.training_days_target, 1))::integer as minimum
    from public.profiles p where p.id = p_user
  ),
  good_weeks as (
    select date_trunc('week', l.performed_on)::date as week
    from public.workout_logs l
    where l.user_id = p_user and l.status = 'completed'
    group by 1
    having count(*) >= (select minimum from me)
  ),
  runs as (
    select g.week, g.week - (row_number() over (order by g.week))::integer * 7 as run from good_weeks g
  ),
  lengths as (
    select count(*)::integer as weeks, max(r.week) as last_week from runs r group by r.run
  )
  select coalesce((
           select l.weeks from lengths l
           where l.last_week >= date_trunc('week', p_today)::date - 7
           order by l.last_week desc limit 1
         ), 0),
         coalesce((select max(l.weeks) from lengths l), 0),
         coalesce((select minimum from me), 3);
$$;

create or replace function public.workout_rhythm()
returns table (current_weeks integer, best_weeks integer, weekly_minimum integer)
language sql
stable
set search_path = ''
as $$
  select * from private.rhythm((select auth.uid()), private.local_today((select auth.uid())));
$$;

-- ---------------------------------------------------------------------------
-- History helpers. Aggregated here because the API returns at most 1,000 rows,
-- which a year of training would quietly exceed.
-- ---------------------------------------------------------------------------
create or replace function public.personal_records()
returns table (
  exercise_key text,
  exercise_name text,
  kind public.exercise_kind,
  best_weight_kg numeric,
  best_weight_reps smallint,
  best_reps smallint,
  best_duration_seconds integer,
  achieved_on date,
  sessions integer,
  last_performed_on date
)
language sql
stable
set search_path = ''
as $$
  with sets as (
    select s.*
    from public.workout_set_logs s
    join public.workout_logs l on l.id = s.workout_log_id
    where s.user_id = (select auth.uid()) and l.status = 'completed'
  ),
  best as (
    -- For assisted movements less help is better, so the lowest number wins.
    select distinct on (s.exercise_key) s.*
    from sets s
    order by s.exercise_key,
             case when s.kind = 'assisted' then s.weight_kg end asc nulls last,
             case when s.kind <> 'assisted' then s.weight_kg end desc nulls last,
             s.duration_seconds desc nulls last,
             s.reps desc nulls last,
             s.performed_on asc
  ),
  totals as (
    select s.exercise_key,
           max(s.reps) as best_reps,
           max(s.duration_seconds) as best_duration,
           count(distinct s.workout_log_id)::integer as sessions,
           max(s.performed_on) as last_on
    from sets s group by s.exercise_key
  )
  select b.exercise_key, b.exercise_name, b.kind, b.weight_kg, b.reps,
         t.best_reps, t.best_duration, b.performed_on, t.sessions, t.last_on
  from best b
  join totals t on t.exercise_key = b.exercise_key
  order by t.last_on desc, b.exercise_name;
$$;

-- The sets from the most recent finished session of each exercise.
create or replace function public.last_performance(p_keys text[])
returns table (
  exercise_key text,
  performed_on date,
  set_number smallint,
  reps smallint,
  weight_kg numeric,
  duration_seconds integer,
  reps_in_reserve smallint
)
language sql
stable
set search_path = ''
as $$
  with latest as (
    select distinct on (s.exercise_key) s.exercise_key, s.workout_log_id
    from public.workout_set_logs s
    join public.workout_logs l on l.id = s.workout_log_id
    where s.user_id = (select auth.uid()) and l.status = 'completed' and s.exercise_key = any (p_keys)
    order by s.exercise_key, s.performed_on desc, l.completed_at desc
  )
  select s.exercise_key, s.performed_on, s.set_number, s.reps, s.weight_kg, s.duration_seconds, s.reps_in_reserve
  from latest
  join public.workout_set_logs s
    on s.workout_log_id = latest.workout_log_id and s.exercise_key = latest.exercise_key
  order by s.exercise_key, s.exercise_position, s.set_number;
$$;

-- One row per habit with every day it was done in the range.
create or replace function public.habit_history(p_from date, p_to date)
returns table (habit_id uuid, days date[])
language sql
stable
set search_path = ''
as $$
  select h.habit_id, array_agg(h.logged_on order by h.logged_on)
  from public.habit_logs h
  where h.user_id = (select auth.uid()) and h.logged_on between p_from and p_to
  group by h.habit_id;
$$;

-- ---------------------------------------------------------------------------
-- Works out which badges have been earned, stores the new ones and returns them
-- so the app can celebrate. Safe to call as often as needed.
-- ---------------------------------------------------------------------------
create or replace function public.refresh_rewards()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_today date;
  v_week date;
  v_month date;
  v_points integer;
  v_stage public.growth_stage;
  v_rhythm integer;
  v_habits integer;
  v_earned jsonb;
begin
  if not private.has_role('primary') then
    return jsonb_build_object('earned', '[]'::jsonb, 'growth', private.growth_json(0));
  end if;

  v_today := private.local_today(v_user);
  v_week := date_trunc('week', v_today)::date;
  v_month := date_trunc('month', v_today)::date;

  select coalesce(sum(p.points), 0) into v_points from private.daily_points(v_user, v_month, v_today) p;
  v_stage := private.growth_stage(v_points);
  select r.current_weeks into v_rhythm from private.rhythm(v_user, v_today) r;
  select count(*) into v_habits from public.habit_definitions h where h.user_id = v_user and h.is_active;

  with week_days as materialized (
    select d.*, p.protein_target_g, p.water_target_ml
    from private.daily_rows(v_user, v_week, v_today) d
    cross join public.profiles p
    where p.id = v_user
  ),
  week as (
    select sum(workouts_completed) as workouts,
           count(*) filter (where protein_g >= protein_target_g * 0.9) as protein_days,
           count(*) filter (where water_ml >= water_target_ml) as water_days,
           count(*) filter (where meals_logged >= 2) as journal_days,
           count(*) filter (where recovery_done > 0) as recovery_days,
           sum(habits_done) as habits,
           count(*) filter (where workouts_completed + food_entries + water_ml + habits_done > 0) as active_days
    from week_days
  ),
  month as (
    select sum(p.workouts) as workouts, count(*) filter (where p.is_active) as active_days
    from private.daily_points(v_user, v_month, v_today) p
  ),
  candidates (badge_key, period, period_start) as (
    select 'week_first_petal', 'week', v_week from week where active_days >= 1
    union all select 'week_strong', 'week', v_week from week where workouts >= 3
    union all select 'week_powerful', 'week', v_week from week where workouts >= 5
    union all select 'week_protein', 'week', v_week from week where protein_days >= 4
    union all select 'week_hydration', 'week', v_week from week where water_days >= 5
    union all select 'week_journal', 'week', v_week from week where journal_days >= 5
    union all select 'week_recovery', 'week', v_week from week where recovery_days >= 3
    union all select 'week_habits', 'week', v_week from week where v_habits > 0 and habits >= v_habits * 7 * 0.6
    union all select 'week_new_best', 'week', v_week
      where exists (
        select 1
        from public.workout_set_logs s
        where s.user_id = v_user and s.kind = 'strength' and s.performed_on between v_week and v_today
          and s.weight_kg > (
            select max(b.weight_kg) from public.workout_set_logs b
            where b.user_id = v_user and b.exercise_key = s.exercise_key and b.performed_on < s.performed_on
          )
      )
    union all select 'month_sprout', 'month', v_month where v_stage >= 'sprout'
    union all select 'month_plant', 'month', v_month where v_stage >= 'plant'
    union all select 'month_bud', 'month', v_month where v_stage >= 'bud'
    union all select 'month_bloom', 'month', v_month where v_stage >= 'bloom'
    union all select 'month_dozen', 'month', v_month from month where workouts >= 12
    union all select 'month_sunny', 'month', v_month from month where active_days >= 20
    union all select 'first_workout', 'lifetime', date '2000-01-01'
      where exists (select 1 from public.workout_logs l where l.user_id = v_user and l.status = 'completed')
    union all select 'rhythm_2', 'lifetime', date '2000-01-01' where v_rhythm >= 2
    union all select 'rhythm_4', 'lifetime', date '2000-01-01' where v_rhythm >= 4
    union all select 'rhythm_8', 'lifetime', date '2000-01-01' where v_rhythm >= 8
    union all select 'rhythm_12', 'lifetime', date '2000-01-01' where v_rhythm >= 12
  ),
  inserted as (
    insert into public.achievements (user_id, badge_key, period, period_start)
    select v_user, c.badge_key, c.period, c.period_start from candidates c
    on conflict on constraint achievements_once_per_period do nothing
    returning badge_key, period, period_start
  )
  select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) into v_earned from inserted i;

  return jsonb_build_object('earned', v_earned, 'growth', private.growth_json(v_points));
end;
$$;

-- ---------------------------------------------------------------------------
-- What the supporter can see: totals for the switches she has turned on.
-- Food diary rows, measurements rows, notes and photos are never included.
-- ---------------------------------------------------------------------------
create or replace function public.get_shared_summary()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_perm public.user_permissions;
  v_owner public.profiles;
  v_today date;
  v_week date;
  v_month date;
  v_result jsonb;
  v_habits integer;
begin
  select up.* into v_perm
  from public.user_permissions up
  where up.supporter_id = (select auth.uid()) and up.is_active;
  if not found then
    return null;
  end if;

  select p.* into v_owner from public.profiles p where p.id = v_perm.owner_id;
  v_today := private.local_today(v_owner.id);
  v_week := date_trunc('week', v_today)::date;
  v_month := date_trunc('month', v_today)::date;
  v_result := jsonb_build_object('name', v_owner.display_name, 'today', v_today);

  if v_perm.share_achievements then
    v_result := v_result || jsonb_build_object(
      'growth', (
        select private.growth_json(coalesce(sum(p.points), 0)::integer)
        from private.daily_points(v_owner.id, v_month, v_today) p
      ),
      'badges', (
        select coalesce(jsonb_agg(jsonb_build_object(
                 'badge_key', b.badge_key, 'period', b.period, 'period_start', b.period_start, 'earned_at', b.earned_at
               ) order by b.earned_at desc), '[]'::jsonb)
        from (
          select a.* from public.achievements a
          where a.user_id = v_owner.id order by a.earned_at desc limit 12
        ) b
      )
    );
  end if;

  if v_perm.share_workouts then
    v_result := v_result || jsonb_build_object('workouts', (
      select jsonb_build_object(
        'completed', (
          select count(*) from public.workout_logs l
          where l.user_id = v_owner.id and l.status = 'completed' and l.performed_on between v_week and v_today
        ),
        'planned', (
          select count(*) from public.workout_plans w where w.user_id = v_owner.id and w.intensity <> 'rest'
        ),
        'rhythm_weeks', r.current_weeks
      )
      from private.rhythm(v_owner.id, v_today) r
    ));
  end if;

  if v_perm.share_habits then
    select count(*) into v_habits
    from public.habit_definitions h where h.user_id = v_owner.id and h.is_active;
    v_result := v_result || jsonb_build_object('habits', jsonb_build_object(
      'done', (select count(*) from public.habit_logs h
               where h.user_id = v_owner.id and h.logged_on between v_week and v_today),
      'possible', v_habits * (v_today - v_week + 1)
    ));
  end if;

  if v_perm.share_water then
    v_result := v_result || jsonb_build_object('water', (
      select jsonb_build_object(
        'goal_days', count(*) filter (where d.water_ml >= v_owner.water_target_ml),
        'days', count(*)
      )
      from private.daily_rows(v_owner.id, v_week, v_today) d
    ));
  end if;

  if v_perm.share_nutrition then
    v_result := v_result || jsonb_build_object('nutrition', (
      select jsonb_build_object(
        'days_logged', count(*) filter (where d.food_entries > 0),
        'average_calories', round(avg(d.calories) filter (where d.food_entries > 0)),
        'average_protein_g', round(avg(d.protein_g) filter (where d.food_entries > 0))
      )
      from private.daily_rows(v_owner.id, v_week, v_today) d
    ));
  end if;

  if v_perm.share_weight then
    v_result := v_result || jsonb_build_object('weight', (
      select jsonb_build_object('latest_kg', m.weight_kg, 'measured_on', m.measured_on, 'start_kg', v_owner.start_weight_kg)
      from public.body_measurements m
      where m.user_id = v_owner.id and m.weight_kg is not null
      order by m.measured_on desc limit 1
    ));
  end if;

  return v_result;
end;
$$;
