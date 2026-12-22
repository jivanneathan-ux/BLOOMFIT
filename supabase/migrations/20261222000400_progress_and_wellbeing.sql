-- BLOOMFIT 04: measurements, progress photos, water, habits and achievements

create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  measured_on date not null,
  weight_kg numeric(5, 2) check (weight_kg between 25 and 350),
  waist_cm numeric(5, 1) check (waist_cm between 30 and 250),
  hips_cm numeric(5, 1) check (hips_cm between 40 and 250),
  thigh_cm numeric(5, 1) check (thigh_cm between 20 and 150),
  -- What else was going on that day. Used to explain normal ups and downs.
  context text[] not null default '{}'
    check (context <@ array['cycle', 'salty_meal', 'poor_sleep', 'travel', 'stress', 'sore']),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint body_measurements_one_per_day unique (user_id, measured_on),
  constraint body_measurements_not_empty check (num_nonnulls(weight_kg, waist_cm, hips_cm, thigh_cm) > 0)
);

create table public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  taken_on date not null,
  pose public.photo_pose not null default 'front',
  storage_path text not null unique check (storage_path like user_id::text || '/%'),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  size_bytes integer not null check (size_bytes between 1 and 8388608),
  width integer check (width between 1 and 20000),
  height integer check (height between 1 and 20000),
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index progress_photos_user_day_idx on public.progress_photos (user_id, taken_on desc);

create table public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  logged_on date not null,
  amount_ml integer not null check (amount_ml between 1 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index water_logs_user_day_idx on public.water_logs (user_id, logged_on desc);

create table public.habit_definitions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  icon text not null default 'flower' check (icon ~ '^[a-z0-9-]{1,40}$'),
  category public.habit_category not null default 'care',
  -- Which other part of the app can hint that this habit is done
  linked_to text check (linked_to in ('protein', 'meals', 'water', 'workout')),
  is_starter boolean not null default false,
  is_active boolean not null default true,
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint habit_definitions_owner_key unique (id, user_id)
);

create index habit_definitions_user_idx on public.habit_definitions (user_id, is_active, position);

-- A row means "done". There is no such thing as a failed day.
create table public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  habit_id uuid not null,
  logged_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- user_id is part of the key so that nobody can probe another person's rows
  constraint habit_logs_once_a_day unique (habit_id, user_id, logged_on),
  constraint habit_logs_habit_fk foreign key (habit_id, user_id)
    references public.habit_definitions (id, user_id) on delete cascade
);

create index habit_logs_user_day_idx on public.habit_logs (user_id, logged_on desc);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_key text not null check (badge_key ~ '^[a-z0-9_]{1,60}$'),
  period text not null check (period in ('week', 'month', 'lifetime')),
  period_start date not null,
  earned_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint achievements_once_per_period unique (user_id, badge_key, period_start)
);

create index achievements_user_earned_idx on public.achievements (user_id, earned_at desc);

create trigger body_measurements_set_updated_at before update on public.body_measurements
  for each row execute function private.set_updated_at();
create trigger progress_photos_set_updated_at before update on public.progress_photos
  for each row execute function private.set_updated_at();
create trigger water_logs_set_updated_at before update on public.water_logs
  for each row execute function private.set_updated_at();
create trigger habit_definitions_set_updated_at before update on public.habit_definitions
  for each row execute function private.set_updated_at();
create trigger habit_logs_set_updated_at before update on public.habit_logs
  for each row execute function private.set_updated_at();
create trigger achievements_set_updated_at before update on public.achievements
  for each row execute function private.set_updated_at();
