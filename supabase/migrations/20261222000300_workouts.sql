-- BLOOMFIT 03: editable weekly programme, workout sessions and set history

create table public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7), -- ISO: 1 = Monday
  title text not null check (char_length(btrim(title)) between 1 and 80),
  intensity public.day_intensity not null default 'focus',
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workout_plans_user_weekday_key unique (user_id, weekday),
  constraint workout_plans_owner_key unique (id, user_id)
);

create table public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  workout_plan_id uuid not null,
  exercise_key text not null check (exercise_key ~ '^[a-z0-9-]{1,80}$'),
  name text not null check (char_length(btrim(name)) between 1 and 80),
  kind public.exercise_kind not null default 'strength',
  muscles text[] not null default '{}' check (cardinality(muscles) <= 8),
  instructions text[] not null default '{}' check (cardinality(instructions) <= 12),
  position smallint not null default 0,
  sets smallint not null default 3 check (sets between 1 and 12),
  reps_min smallint check (reps_min between 1 and 200),
  reps_max smallint check (reps_max between 1 and 200),
  per_side boolean not null default false,
  duration_seconds integer check (duration_seconds between 5 and 14400),
  rest_seconds smallint not null default 60 check (rest_seconds between 0 and 900),
  target_weight_kg numeric(6, 2) check (target_weight_kg between 0 and 1000),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workout_exercises_rep_range check (reps_min is null or reps_max is null or reps_max >= reps_min),
  constraint workout_exercises_plan_fk foreign key (workout_plan_id, user_id)
    references public.workout_plans (id, user_id) on delete cascade
);

create index workout_exercises_plan_idx on public.workout_exercises (workout_plan_id, position);
create index workout_exercises_user_key_idx on public.workout_exercises (user_id, exercise_key);

-- One row per session. "exercises" is a snapshot, so editing the programme later
-- never rewrites history.
create table public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  workout_plan_id uuid,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  performed_on date not null,
  status public.workout_status not null default 'in_progress',
  readiness public.readiness not null default 'good',
  exercises jsonb not null default '[]'::jsonb
    check (jsonb_typeof(exercises) = 'array' and jsonb_array_length(exercises) <= 30),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  duration_seconds integer check (duration_seconds between 0 and 86400),
  energy smallint check (energy between 1 and 5),
  note text check (char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workout_logs_owner_key unique (id, user_id),
  constraint workout_logs_completed_has_time check (status <> 'completed' or completed_at is not null),
  constraint workout_logs_plan_fk foreign key (workout_plan_id, user_id)
    references public.workout_plans (id, user_id) on delete set null (workout_plan_id)
);

create unique index workout_logs_one_active_idx on public.workout_logs (user_id) where status = 'in_progress';
create index workout_logs_user_day_idx on public.workout_logs (user_id, performed_on desc);
create index workout_logs_plan_idx on public.workout_logs (workout_plan_id);

create table public.workout_set_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  workout_log_id uuid not null,
  exercise_key text not null check (exercise_key ~ '^[a-z0-9-]{1,80}$'),
  exercise_name text not null check (char_length(btrim(exercise_name)) between 1 and 80),
  kind public.exercise_kind not null default 'strength',
  exercise_position smallint not null default 0 check (exercise_position between 0 and 60),
  set_number smallint not null check (set_number between 1 and 20),
  reps smallint check (reps between 0 and 500),
  weight_kg numeric(6, 2) check (weight_kg between 0 and 1000),
  duration_seconds integer check (duration_seconds between 0 and 14400),
  reps_in_reserve smallint check (reps_in_reserve between 0 and 10),
  performed_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workout_set_logs_slot_key unique (workout_log_id, user_id, exercise_position, set_number),
  constraint workout_set_logs_log_fk foreign key (workout_log_id, user_id)
    references public.workout_logs (id, user_id) on delete cascade
);

create index workout_set_logs_history_idx on public.workout_set_logs (user_id, exercise_key, performed_on desc);

create trigger workout_plans_set_updated_at before update on public.workout_plans
  for each row execute function private.set_updated_at();
create trigger workout_exercises_set_updated_at before update on public.workout_exercises
  for each row execute function private.set_updated_at();
create trigger workout_logs_set_updated_at before update on public.workout_logs
  for each row execute function private.set_updated_at();
create trigger workout_set_logs_set_updated_at before update on public.workout_set_logs
  for each row execute function private.set_updated_at();
