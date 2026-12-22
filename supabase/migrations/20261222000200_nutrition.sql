-- BLOOMFIT 02: saved foods, food diary and meal planner
-- Nutrition values are per serving. Totals are generated so they always match.

create table public.saved_foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  category text not null default 'Meal' check (char_length(category) between 1 and 40),
  meal_type public.meal_slot,
  serving_label text not null default '1 serving' check (char_length(btrim(serving_label)) between 1 and 60),
  calories numeric(7, 1) not null default 0 check (calories between 0 and 5000),
  protein_g numeric(6, 1) not null default 0 check (protein_g between 0 and 500),
  carbs_g numeric(6, 1) not null default 0 check (carbs_g between 0 and 1000),
  fat_g numeric(6, 1) not null default 0 check (fat_g between 0 and 500),
  price_rm numeric(8, 2) check (price_rm between 0 and 10000),
  image_key text check (image_key ~ '^[a-z0-9-]{1,60}$'),
  is_approximate boolean not null default true,
  is_favourite boolean not null default false,
  is_starter boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint saved_foods_owner_key unique (id, user_id)
);

comment on column public.saved_foods.is_approximate is 'True until she confirms the numbers herself.';

create index saved_foods_user_name_idx on public.saved_foods (user_id, lower(name));
create index saved_foods_user_slot_idx on public.saved_foods (user_id, meal_type);

create table public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  planned_on date not null,
  meal_type public.meal_slot not null,
  saved_food_id uuid,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  category text not null default 'Meal' check (char_length(category) between 1 and 40),
  serving_label text not null default '1 serving' check (char_length(btrim(serving_label)) between 1 and 60),
  calories numeric(7, 1) not null default 0 check (calories between 0 and 5000),
  protein_g numeric(6, 1) not null default 0 check (protein_g between 0 and 500),
  carbs_g numeric(6, 1) not null default 0 check (carbs_g between 0 and 1000),
  fat_g numeric(6, 1) not null default 0 check (fat_g between 0 and 500),
  price_rm numeric(8, 2) not null default 0 check (price_rm between 0 and 10000),
  image_key text check (image_key ~ '^[a-z0-9-]{1,60}$'),
  is_approximate boolean not null default true,
  is_favourite boolean not null default false,
  note text check (char_length(note) <= 500),
  position smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint meal_plans_owner_key unique (id, user_id),
  constraint meal_plans_saved_food_fk foreign key (saved_food_id, user_id)
    references public.saved_foods (id, user_id) on delete set null (saved_food_id)
);

create index meal_plans_user_day_idx on public.meal_plans (user_id, planned_on, meal_type);
create index meal_plans_saved_food_idx on public.meal_plans (saved_food_id);

create table public.food_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  logged_on date not null,
  meal_type public.meal_slot not null,
  saved_food_id uuid,
  meal_plan_id uuid,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  serving_label text not null default '1 serving' check (char_length(btrim(serving_label)) between 1 and 60),
  servings numeric(6, 2) not null default 1 check (servings > 0 and servings <= 50),
  calories numeric(7, 1) not null default 0 check (calories between 0 and 5000),
  protein_g numeric(6, 1) not null default 0 check (protein_g between 0 and 500),
  carbs_g numeric(6, 1) not null default 0 check (carbs_g between 0 and 1000),
  fat_g numeric(6, 1) not null default 0 check (fat_g between 0 and 500),
  price_rm numeric(8, 2) check (price_rm between 0 and 10000),
  total_calories numeric(10, 1) generated always as (round(calories * servings, 1)) stored,
  total_protein_g numeric(9, 1) generated always as (round(protein_g * servings, 1)) stored,
  total_carbs_g numeric(9, 1) generated always as (round(carbs_g * servings, 1)) stored,
  total_fat_g numeric(9, 1) generated always as (round(fat_g * servings, 1)) stored,
  is_approximate boolean not null default true,
  note text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint food_entries_saved_food_fk foreign key (saved_food_id, user_id)
    references public.saved_foods (id, user_id) on delete set null (saved_food_id),
  constraint food_entries_meal_plan_fk foreign key (meal_plan_id, user_id)
    references public.meal_plans (id, user_id) on delete set null (meal_plan_id)
);

create index food_entries_user_day_idx on public.food_entries (user_id, logged_on desc, meal_type);
create index food_entries_saved_food_idx on public.food_entries (saved_food_id);
create index food_entries_meal_plan_idx on public.food_entries (meal_plan_id);

create trigger saved_foods_set_updated_at before update on public.saved_foods
  for each row execute function private.set_updated_at();
create trigger meal_plans_set_updated_at before update on public.meal_plans
  for each row execute function private.set_updated_at();
create trigger food_entries_set_updated_at before update on public.food_entries
  for each row execute function private.set_updated_at();
