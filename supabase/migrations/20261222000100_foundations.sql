-- BLOOMFIT 01: foundations
-- Profiles, roles, private invitations and the link between the two accounts.
--
-- Conventions used in every migration:
--   * UUID primary keys, created_at / updated_at on every table
--   * row level security on every table, plus explicit grants (Supabase grants
--     new public objects to anon by default, so everything is revoked first)
--   * "private" holds helpers and secrets and is never exposed by the API

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;

-- Function permissions are handled in one place: 20261222000900_security.sql revokes
-- everything and grants back a short allow-list.

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.app_role as enum ('primary', 'supporter');
create type public.meal_slot as enum ('breakfast', 'lunch', 'dinner', 'snack');
create type public.day_intensity as enum ('focus', 'light', 'rest');
create type public.exercise_kind as enum ('strength', 'bodyweight', 'assisted', 'timed', 'cardio');
create type public.workout_status as enum ('in_progress', 'completed');
create type public.readiness as enum ('good', 'tired', 'sore');
create type public.photo_pose as enum ('front', 'side', 'back', 'other');
create type public.habit_category as enum ('nourish', 'move', 'recover', 'care');
create type public.message_kind as enum ('encouragement', 'weekly_note', 'workout_motivation', 'personal');
create type public.reminder_kind as enum (
  'breakfast', 'lunch', 'dinner', 'water', 'gym',
  'weekly_measurement', 'weekly_summary', 'recovery', 'new_note'
);
create type public.growth_stage as enum ('seed', 'sprout', 'plant', 'bud', 'bloom');

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- Everything here is private to its owner. A partner's name is only ever
-- available through public.get_connection().
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.app_role not null default 'primary',
  display_name text not null default 'Lovely'
    check (char_length(btrim(display_name)) between 1 and 60),
  avatar_path text
    check (avatar_path is null or avatar_path like id::text || '/%'),
  timezone text not null default 'Asia/Kuala_Lumpur'
    check (char_length(timezone) between 1 and 64),
  theme text not null default 'light' check (theme in ('light', 'night', 'auto')),

  -- About her (all optional, all editable)
  age smallint check (age between 13 and 120),
  height_cm numeric(5, 1) check (height_cm between 90 and 250),
  start_weight_kg numeric(5, 2) check (start_weight_kg between 25 and 350),
  goal_weight_kg numeric(5, 2) check (goal_weight_kg between 25 and 350),
  workplace text check (char_length(workplace) <= 160),
  gym text check (char_length(gym) <= 160),
  lifestyle_note text check (char_length(lifestyle_note) <= 300),
  primary_goal text check (char_length(primary_goal) <= 200),
  objectives text[] not null default '{}' check (cardinality(objectives) <= 12),
  training_days_target smallint not null default 5 check (training_days_target between 0 and 7),

  -- Daily targets. The 1,200 kcal floor is deliberate: BLOOMFIT never supports crash dieting.
  calorie_target integer not null default 1650 check (calorie_target between 1200 and 5000),
  protein_target_g integer not null default 110 check (protein_target_g between 20 and 400),
  carbs_target_g integer not null default 175 check (carbs_target_g between 20 and 800),
  fat_target_g integer not null default 55 check (fat_target_g between 15 and 300),
  water_target_ml integer not null default 2000 check (water_target_ml between 500 and 6000),

  -- Meal budget in RM
  breakfast_budget numeric(8, 2) not null default 17 check (breakfast_budget between 0 and 10000),
  lunch_budget numeric(8, 2) not null default 30 check (lunch_budget between 0 and 10000),
  dinner_budget numeric(8, 2) not null default 30 check (dinner_budget between 0 and 10000),
  daily_budget numeric(8, 2) not null default 77 check (daily_budget between 0 and 50000),
  weekly_budget numeric(9, 2) not null default 539 check (weekly_budget between 0 and 350000),

  welcomed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'One row per account. Private to its owner.';
comment on column public.profiles.goal_weight_kg is 'A longer-term direction, never a deadline.';

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- A bad time zone would break "today" and every reminder, so it is refused at the door.
create or replace function private.check_timezone()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform now() at time zone new.timezone;
  return new;
exception when invalid_parameter_value then
  raise exception 'Unknown time zone' using errcode = '22023';
end;
$$;

create trigger profiles_check_timezone before insert or update of timezone on public.profiles
  for each row execute function private.check_timezone();

-- ---------------------------------------------------------------------------
-- The link between the primary user and her supporter, and what she shares.
-- Every sharing switch is off until she turns it on.
-- ---------------------------------------------------------------------------
create table public.user_permissions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  supporter_id uuid not null references public.profiles (id) on delete cascade,
  is_active boolean not null default true,
  share_achievements boolean not null default false,
  share_workouts boolean not null default false,
  share_habits boolean not null default false,
  share_water boolean not null default false,
  share_nutrition boolean not null default false,
  share_weight boolean not null default false,
  share_read_receipts boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_permissions_distinct_people check (owner_id <> supporter_id),
  constraint user_permissions_pair_key unique (owner_id, supporter_id)
);

create unique index user_permissions_one_supporter_idx on public.user_permissions (owner_id) where is_active;
create unique index user_permissions_one_owner_idx on public.user_permissions (supporter_id) where is_active;
create index user_permissions_supporter_idx on public.user_permissions (supporter_id);

create trigger user_permissions_set_updated_at before update on public.user_permissions
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- Invitations. Codes are stored as hashes. "starter" carries the personal
-- details to preload and is wiped the moment the invitation is used.
-- ---------------------------------------------------------------------------
create table private.invites (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique,
  role public.app_role not null,
  pair_id uuid,
  owner_id uuid references public.profiles (id) on delete cascade,
  starter jsonb not null default '{}'::jsonb,
  label text,
  expires_at timestamptz,
  claimed_by uuid references auth.users (id) on delete set null,
  claimed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index invites_pair_idx on private.invites (pair_id);
create index invites_owner_idx on private.invites (owner_id);
create index invites_claimed_by_idx on private.invites (claimed_by);

create trigger invites_set_updated_at before update on private.invites
  for each row execute function private.set_updated_at();

alter table private.invites enable row level security;
revoke all on private.invites from public, anon, authenticated;

create or replace function private.hash_code(p_code text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(
    sha256(convert_to(upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g')), 'UTF8')),
    'hex'
  );
$$;

-- Twelve hexadecimal characters from a cryptographic UUID: XXXX-XXXX-XXXX
create or replace function private.new_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select substr(raw, 1, 4) || '-' || substr(raw, 5, 4) || '-' || substr(raw, 9, 4)
  from (select upper(replace(gen_random_uuid()::text, '-', '')) as raw) as r;
$$;

-- Run from the SQL editor. Returns the plain code once; only its hash is kept.
create or replace function private.create_invite(
  p_role public.app_role,
  p_starter jsonb default '{}'::jsonb,
  p_pair uuid default null,
  p_label text default null,
  p_valid_for interval default null
)
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_code text := private.new_code();
begin
  insert into private.invites (code_hash, role, pair_id, starter, label, expires_at)
  values (
    private.hash_code(v_code), p_role, p_pair, coalesce(p_starter, '{}'::jsonb), p_label,
    case when p_valid_for is null then null else now() + p_valid_for end
  );
  return v_code;
end;
$$;

create or replace function private.find_open_invite(p_code text)
returns private.invites
language sql
stable
security definer
set search_path = ''
as $$
  select i.*
  from private.invites i
  where i.code_hash = private.hash_code(p_code)
    and i.claimed_at is null
    and (i.expires_at is null or i.expires_at > now());
$$;

-- ---------------------------------------------------------------------------
-- Small helpers
-- ---------------------------------------------------------------------------
-- Today's date where she is. Runs as the caller, so RLS still applies.
create or replace function private.local_today(p_user uuid)
returns date
language sql
stable
set search_path = ''
as $$
  select (
    now() at time zone coalesce(
      (select p.timezone from public.profiles p where p.id = p_user), 'Asia/Kuala_Lumpur'
    )
  )::date;
$$;

create or replace function private.has_role(p_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = p_role
  );
$$;

-- True when the signed-in supporter is actively linked to p_owner.
create or replace function private.supports(p_owner uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_permissions up
    where up.is_active
      and up.owner_id = p_owner
      and up.supporter_id = (select auth.uid())
  );
$$;

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_permissions enable row level security;

revoke all on public.profiles from anon, authenticated;
revoke all on public.user_permissions from anon, authenticated;

-- Column grants: nobody can change their own role, id or timestamps.
grant select on public.profiles to authenticated;
grant update (
  display_name, avatar_path, timezone, theme, age, height_cm, start_weight_kg, goal_weight_kg,
  workplace, gym, lifestyle_note, primary_goal, objectives, training_days_target,
  calorie_target, protein_target_g, carbs_target_g, fat_target_g, water_target_ml,
  breakfast_budget, lunch_budget, dinner_budget, daily_budget, weekly_budget, welcomed_at
) on public.profiles to authenticated;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "Update own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

-- Only the sharing switches are editable, and only by the person who is sharing.
grant select on public.user_permissions to authenticated;
grant update (
  share_achievements, share_workouts, share_habits, share_water,
  share_nutrition, share_weight, share_read_receipts
) on public.user_permissions to authenticated;

create policy "See own connection" on public.user_permissions
  for select to authenticated using (
    (select auth.uid()) = owner_id or (is_active and (select auth.uid()) = supporter_id)
  );
create policy "Owner chooses what to share" on public.user_permissions
  for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
