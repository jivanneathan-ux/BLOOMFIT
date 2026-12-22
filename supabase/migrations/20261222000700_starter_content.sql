-- BLOOMFIT 07: starter content for a new primary account
-- Everything created here belongs to her and is fully editable.
-- Nutrition values and prices are rough estimates and are flagged as approximate.

create or replace function private.seed_workout_programme(p_user uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  insert into public.workout_plans (user_id, weekday, title, intensity, note)
  values
    (p_user, 1, 'Glutes and Hamstrings', 'focus', 'Leave one to three reps in the tank on most sets.'),
    (p_user, 2, 'Back, Shoulders and Core', 'focus', 'Slow and controlled beats heavy and rushed.'),
    (p_user, 3, 'Quads and Glutes', 'focus', 'Take the full rest between sets. It is part of the work.'),
    (p_user, 4, 'Cardio and Core', 'light', 'A lighter day on purpose. You should finish with energy left.'),
    (p_user, 5, 'Glutes and Hamstrings', 'focus', 'Match last time, or add a little if it felt easy.'),
    (p_user, 6, 'Upper Body and Cardio', 'focus', 'Swap this for a walk if your body is asking for it.'),
    (p_user, 7, 'Rest and Recovery', 'rest', 'Strong girls need rest too.')
  on conflict (user_id, weekday) do nothing;

  insert into public.workout_exercises (
    user_id, workout_plan_id, exercise_key, name, kind, muscles, position,
    sets, reps_min, reps_max, per_side, duration_seconds, rest_seconds
  )
  select p_user, w.id, e.exercise_key, e.name, e.kind::public.exercise_kind, e.muscles, e.position,
         e.sets, e.reps_min, e.reps_max, e.per_side, e.duration_seconds, e.rest_seconds
  from (
    values
      -- Monday
      (1, 1, 'hip-thrust-machine', 'Hip thrust machine', 'strength', array['Glutes', 'Hamstrings'], 4, 10, 12, false, null::integer, 90),
      (1, 2, 'romanian-deadlift', 'Romanian deadlift', 'strength', array['Hamstrings', 'Glutes', 'Lower back'], 3, 10, 10, false, null, 90),
      (1, 3, 'seated-leg-curl', 'Seated leg curl', 'strength', array['Hamstrings'], 3, 12, 12, false, null, 60),
      (1, 4, 'cable-kickback', 'Cable kickbacks', 'strength', array['Glutes'], 3, 12, 15, true, null, 45),
      (1, 5, 'hip-abduction', 'Hip abduction', 'strength', array['Side glutes'], 3, 15, 15, false, null, 45),
      (1, 6, 'incline-treadmill', 'Incline treadmill', 'cardio', array['Glutes', 'Calves', 'Heart'], 1, null, null, false, 900, 0),
      -- Tuesday
      (2, 1, 'lat-pulldown', 'Lat pulldown', 'strength', array['Back', 'Biceps'], 3, 12, 12, false, null, 75),
      (2, 2, 'seated-cable-row', 'Seated cable row', 'strength', array['Mid back', 'Biceps'], 3, 12, 12, false, null, 75),
      (2, 3, 'dumbbell-shoulder-press', 'Dumbbell shoulder press', 'strength', array['Shoulders', 'Triceps'], 3, 10, 10, false, null, 75),
      (2, 4, 'lateral-raise', 'Lateral raises', 'strength', array['Side shoulders'], 3, 12, 12, false, null, 45),
      (2, 5, 'plank', 'Plank', 'timed', array['Deep core'], 3, null, null, false, 30, 45),
      (2, 6, 'dead-bug', 'Dead bugs', 'bodyweight', array['Deep core'], 3, 12, 12, false, null, 45),
      -- Wednesday
      (3, 1, 'leg-press', 'Leg press', 'strength', array['Quads', 'Glutes'], 3, 12, 12, false, null, 90),
      (3, 2, 'goblet-squat', 'Goblet squat', 'strength', array['Quads', 'Glutes', 'Core'], 3, 12, 12, false, null, 75),
      (3, 3, 'bulgarian-split-squat', 'Bulgarian split squat', 'strength', array['Glutes', 'Quads'], 3, 10, 10, true, null, 75),
      (3, 4, 'leg-extension', 'Leg extension', 'strength', array['Quads'], 3, 12, 12, false, null, 60),
      (3, 5, 'hip-abduction', 'Hip abduction', 'strength', array['Side glutes'], 3, 15, 15, false, null, 45),
      -- Thursday
      (4, 1, 'incline-treadmill', 'Incline treadmill', 'cardio', array['Glutes', 'Calves', 'Heart'], 1, null, null, false, 1200, 0),
      (4, 2, 'stationary-cycling', 'Stationary cycling', 'cardio', array['Quads', 'Heart'], 1, null, null, false, 600, 0),
      (4, 3, 'dead-bug', 'Dead bugs', 'bodyweight', array['Deep core'], 3, 12, 12, false, null, 45),
      (4, 4, 'side-plank', 'Side plank', 'timed', array['Obliques', 'Side glutes'], 3, null, null, true, 20, 45),
      (4, 5, 'bird-dog', 'Bird dogs', 'bodyweight', array['Core', 'Lower back', 'Glutes'], 3, 12, 12, false, null, 45),
      -- Friday
      (5, 1, 'hip-thrust', 'Hip thrust', 'strength', array['Glutes', 'Hamstrings'], 3, 10, 10, false, null, 90),
      (5, 2, 'dumbbell-romanian-deadlift', 'Dumbbell Romanian deadlift', 'strength', array['Hamstrings', 'Glutes'], 3, 10, 10, false, null, 75),
      (5, 3, 'lying-leg-curl', 'Lying leg curl', 'strength', array['Hamstrings'], 3, 12, 12, false, null, 60),
      (5, 4, 'cable-kickback', 'Cable kickbacks', 'strength', array['Glutes'], 3, 15, 15, true, null, 45),
      (5, 5, 'hip-abduction', 'Hip abduction', 'strength', array['Side glutes'], 3, 15, 15, false, null, 45),
      -- Saturday
      (6, 1, 'chest-press', 'Chest press', 'strength', array['Chest', 'Triceps'], 3, 12, 12, false, null, 75),
      (6, 2, 'assisted-pull-up', 'Assisted pull-ups', 'assisted', array['Back', 'Biceps'], 3, 10, 10, false, null, 90),
      (6, 3, 'seated-cable-row', 'Seated cable row', 'strength', array['Mid back', 'Biceps'], 3, 12, 12, false, null, 75),
      (6, 4, 'lateral-raise', 'Lateral raises', 'strength', array['Side shoulders'], 3, 12, 12, false, null, 45),
      (6, 5, 'triceps-pushdown', 'Triceps pushdowns', 'strength', array['Triceps'], 3, 12, 12, false, null, 45),
      (6, 6, 'incline-treadmill', 'Incline treadmill', 'cardio', array['Glutes', 'Calves', 'Heart'], 1, null, null, false, 1200, 0)
  ) as e (weekday, position, exercise_key, name, kind, muscles, sets, reps_min, reps_max, per_side, duration_seconds, rest_seconds)
  join public.workout_plans w on w.user_id = p_user and w.weekday = e.weekday
  where not exists (select 1 from public.workout_exercises x where x.workout_plan_id = w.id);
end;
$$;

create or replace function private.seed_foods(p_user uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.saved_foods (
    user_id, name, category, meal_type, serving_label,
    calories, protein_g, carbs_g, fat_g, price_rm, image_key, is_approximate, is_starter
  )
  select p_user, f.name, f.category, f.meal_type::public.meal_slot, f.serving_label,
         f.calories, f.protein_g, f.carbs_g, f.fat_g, f.price_rm, f.image_key, true, true
  from (
    values
      ('Eggs and wholemeal toast', 'Eggs', 'breakfast', '2 eggs, 2 slices', 360, 21, 31, 17, 12.00, 'eggs-toast'),
      ('Tuna sandwich', 'Sandwich', 'breakfast', '1 sandwich', 340, 26, 32, 12, 13.00, 'tuna-sandwich'),
      ('Greek yogurt and oats', 'Yogurt', 'breakfast', '1 bowl', 325, 24, 41, 7, 15.00, 'yogurt-oats'),
      ('Banana and milk', 'Quick bite', 'breakfast', '1 banana, 300 ml milk', 275, 12, 45, 5, 6.00, 'banana-milk'),
      ('Egg sandwich', 'Sandwich', 'breakfast', '1 sandwich', 375, 19, 32, 19, 10.00, 'egg-sandwich'),
      ('Oatmeal and boiled eggs', 'Oats', 'breakfast', '1 bowl, 2 eggs', 370, 22, 34, 16, 11.00, 'oatmeal-eggs'),
      ('Grilled chicken rice bowl', 'Rice bowl', 'lunch', '1 bowl', 520, 42, 58, 13, 24.00, 'grilled-chicken-bowl'),
      ('Chicken rice with extra chicken', 'Chicken rice', 'lunch', '1 plate', 650, 42, 68, 23, 18.00, 'chicken-rice'),
      ('Tandoori chicken bowl', 'Rice bowl', 'lunch', '1 bowl', 540, 44, 52, 17, 26.00, 'tandoori-bowl'),
      ('Chicken wrap', 'Wrap', 'lunch', '1 wrap', 455, 33, 42, 17, 22.00, 'chicken-wrap'),
      ('Salmon rice bowl', 'Rice bowl', 'lunch', '1 bowl', 575, 34, 58, 23, 30.00, 'salmon-bowl'),
      ('Japanese chicken donburi', 'Donburi', 'lunch', '1 bowl', 620, 36, 78, 18, 27.00, 'chicken-donburi'),
      ('Grilled fish and rice', 'Fish', 'dinner', '1 plate', 470, 36, 52, 13, 25.00, 'grilled-fish-rice'),
      ('Chicken teriyaki donburi', 'Donburi', 'dinner', '1 bowl', 605, 37, 80, 15, 27.00, 'teriyaki-donburi'),
      ('Steamed fish and tofu', 'Fish', 'dinner', '1 plate', 380, 40, 14, 18, 28.00, 'steamed-fish-tofu'),
      ('Grilled chicken and sweet potato', 'Chicken', 'dinner', '1 plate', 455, 42, 42, 13, 26.00, 'chicken-sweet-potato'),
      ('Salmon and vegetables', 'Fish', 'dinner', '1 plate', 450, 35, 16, 27, 30.00, 'salmon-vegetables'),
      ('Chicken rice bowl', 'Rice bowl', 'dinner', '1 bowl', 535, 38, 62, 15, 22.00, 'chicken-rice-bowl'),
      ('Greek yogurt cup', 'Yogurt', 'snack', '150 g', 110, 14, 7, 3, 7.00, 'yogurt-cup'),
      ('Protein shake', 'Protein', 'snack', '1 scoop with water', 120, 24, 3, 2, 8.00, 'protein-shake'),
      ('Apple', 'Fruit', 'snack', '1 medium', 95, 0.5, 25, 0.3, 2.50, 'apple'),
      ('Almonds', 'Nuts', 'snack', 'Small handful, 25 g', 145, 5, 5, 12.5, 4.00, 'almonds'),
      ('Edamame', 'Protein', 'snack', '1 cup', 190, 17, 15, 8, 9.00, 'edamame'),
      ('Unsweetened soy milk', 'Drink', 'snack', '250 ml', 85, 7, 4, 4, 3.50, 'soy-milk')
  ) as f (name, category, meal_type, serving_label, calories, protein_g, carbs_g, fat_g, price_rm, image_key)
  where not exists (
    select 1 from public.saved_foods s where s.user_id = p_user and s.is_starter
  );
$$;

create or replace function private.seed_habits(p_user uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.habit_definitions (user_id, name, icon, category, linked_to, is_starter, position)
  select p_user, h.name, h.icon, h.category::public.habit_category, h.linked_to, true, h.position
  from (
    values
      (1, 'Ate enough protein', 'egg', 'nourish', 'protein'),
      (2, 'Ate balanced meals', 'salad', 'nourish', 'meals'),
      (3, 'Drank enough water', 'droplets', 'nourish', 'water'),
      (4, 'Completed workout or recovery activity', 'dumbbell', 'move', 'workout'),
      (5, 'Walked during the day', 'footprints', 'move', null),
      (6, 'Slept 7–9 hours', 'moon', 'recover', null),
      (7, 'Took personal care time', 'sparkles', 'care', null),
      (8, 'Completed daily stretching if needed', 'stretch', 'recover', null)
  ) as h (position, name, icon, category, linked_to)
  where not exists (
    select 1 from public.habit_definitions d where d.user_id = p_user and d.is_starter
  );
$$;

-- Every reminder starts switched off. Times are only suggestions.
create or replace function private.seed_reminders(p_user uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.notification_preferences (user_id, kind, is_enabled, times, days)
  select p_user, r.kind::public.reminder_kind, false, r.times::time[], r.days::smallint[]
  from (
    values
      ('breakfast', '{08:00}', '{1,2,3,4,5,6,7}'),
      ('lunch', '{12:30}', '{1,2,3,4,5,6,7}'),
      ('dinner', '{19:00}', '{1,2,3,4,5,6,7}'),
      ('water', '{10:00,13:00,16:00,19:00}', '{1,2,3,4,5,6,7}'),
      ('gym', '{18:00}', '{1,2,3,4,5,6}'),
      ('weekly_measurement', '{09:00}', '{7}'),
      ('weekly_summary', '{20:00}', '{7}'),
      ('recovery', '{11:00}', '{7}'),
      ('new_note', '{}', '{1,2,3,4,5,6,7}')
  ) as r (kind, times, days)
  on conflict (user_id, kind) do nothing;
$$;

-- Fills the empty slots of a week by rotating through favourites and saved meals.
-- Never touches a slot she has already planned.
create or replace function private.fill_week(p_user uuid, p_week_start date)
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_added integer;
begin
  if extract(isodow from p_week_start) <> 1 then
    raise exception 'A week starts on a Monday' using errcode = '22023';
  end if;

  with foods as (
    select f.*,
           row_number() over (partition by f.meal_type order by f.is_favourite desc, f.created_at, f.name, f.id) - 1 as rank,
           count(*) over (partition by f.meal_type) as available
    from public.saved_foods f
    where f.user_id = p_user and f.meal_type in ('breakfast', 'lunch', 'dinner')
  ),
  slots as (
    select p_week_start + n as day, n, s.slot
    from generate_series(0, 6) as n
    cross join unnest(array['breakfast', 'lunch', 'dinner']::public.meal_slot[]) as s (slot)
  )
  insert into public.meal_plans (
    user_id, planned_on, meal_type, saved_food_id, name, category, serving_label,
    calories, protein_g, carbs_g, fat_g, price_rm, image_key, is_approximate, is_favourite
  )
  select p_user, s.day, s.slot, f.id, f.name, f.category, f.serving_label,
         f.calories, f.protein_g, f.carbs_g, f.fat_g, coalesce(f.price_rm, 0), f.image_key, f.is_approximate, f.is_favourite
  from slots s
  join foods f on f.meal_type = s.slot and f.rank = s.n % f.available
  where not exists (
    select 1 from public.meal_plans m
    where m.user_id = p_user and m.planned_on = s.day and m.meal_type = s.slot
  );

  get diagnostics v_added = row_count;
  return v_added;
end;
$$;

create or replace function public.fill_meal_week(p_week_start date)
returns integer
language sql
volatile
set search_path = ''
as $$
  select private.fill_week((select auth.uid()), p_week_start);
$$;

-- Copies one week's plan into another, skipping slots that are already planned.
create or replace function public.copy_meal_week(p_from date, p_to date)
returns integer
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_added integer;
begin
  if extract(isodow from p_from) <> 1 or extract(isodow from p_to) <> 1 or p_from = p_to then
    raise exception 'Choose two different weeks' using errcode = '22023';
  end if;

  insert into public.meal_plans (
    user_id, planned_on, meal_type, saved_food_id, name, category, serving_label,
    calories, protein_g, carbs_g, fat_g, price_rm, image_key, is_approximate, is_favourite, note, position
  )
  select m.user_id, p_to + (m.planned_on - p_from), m.meal_type, m.saved_food_id, m.name, m.category, m.serving_label,
         m.calories, m.protein_g, m.carbs_g, m.fat_g, m.price_rm, m.image_key, m.is_approximate, m.is_favourite, m.note, m.position
  from public.meal_plans m
  where m.user_id = (select auth.uid())
    and m.planned_on between p_from and p_from + 6
    and not exists (
      select 1 from public.meal_plans x
      where x.user_id = m.user_id and x.meal_type = m.meal_type and x.planned_on = p_to + (m.planned_on - p_from)
    );

  get diagnostics v_added = row_count;
  return v_added;
end;
$$;

create or replace function private.seed_starter_content(p_user uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.seed_workout_programme(p_user);
  perform private.seed_foods(p_user);
  perform private.seed_habits(p_user);
  perform private.seed_reminders(p_user);
  perform private.fill_week(p_user, date_trunc('week', private.local_today(p_user))::date);
end;
$$;
