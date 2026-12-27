-- Post-workout aftercare: when she finishes a workout, BLOOMFIT schedules a
-- short caring sequence (shower, eat, water, rest). The steps show as a
-- tick-off card in the app, and arrive as phone nudges when she has switched
-- the "After workouts" reminder on. Rows belong to her alone, like a workout.


-- New accounts start with the new reminder switched off, like all the others.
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
      ('post_workout', '{}', '{1,2,3,4,5,6,7}'),
      ('new_note', '{}', '{1,2,3,4,5,6,7}')
  ) as r (kind, times, days)
  on conflict (user_id, kind) do nothing;
$$;

-- Timed reminders skip post_workout too: it has no clock times, it follows workouts.
create or replace function public.claim_due_reminders()
returns table (user_id uuid, kind public.reminder_kind, endpoint text, p256dh text, auth_key text)
language sql
volatile
security definer
set search_path = ''
as $$
  with candidates as (
    select np.id, np.user_id, np.kind, np.times, np.days, np.last_sent_at, p.timezone,
           (now() at time zone p.timezone) as local_now
    from public.notification_preferences np
    join public.profiles p on p.id = np.user_id
    where np.is_enabled and np.kind not in ('new_note', 'post_workout')
      and exists (select 1 from public.push_subscriptions s where s.user_id = np.user_id)
  ),
  due as (
    select c.id
    from candidates c
    where extract(isodow from c.local_now)::smallint = any (c.days)
      and exists (
        select 1 from unnest(c.times) as t (at)
        where c.local_now >= c.local_now::date + t.at
          and c.local_now < c.local_now::date + t.at + interval '30 minutes'
          and (c.last_sent_at is null or (c.last_sent_at at time zone c.timezone) < c.local_now::date + t.at)
      )
  ),
  claimed as (
    update public.notification_preferences np
    set last_sent_at = now()
    from due where np.id = due.id
    returning np.user_id, np.kind
  )
  select c.user_id, c.kind, s.endpoint, s.p256dh, s.auth_key
  from claimed c
  join public.push_subscriptions s on s.user_id = c.user_id
  join public.profiles p on p.id = c.user_id
  where not private.reminder_is_done(c.user_id, c.kind, (now() at time zone p.timezone)::date);
$$;

create table public.workout_care_reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  workout_log_id uuid not null references public.workout_logs (id) on delete cascade,
  step text not null check (step in ('shower', 'eat', 'water', 'rest')),
  due_at timestamptz not null,
  -- Stamped by the reminder job the moment the step is claimed, so a nudge
  -- is sent once only. Stale rows are stamped too, quietly, never sent late.
  sent_at timestamptz,
  -- Stamped when she ticks the step off on her aftercare card.
  done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workout_care_reminders_once_per_step unique (workout_log_id, step)
);

create index workout_care_reminders_due_idx on public.workout_care_reminders (due_at)
  where sent_at is null;
create index workout_care_reminders_user_idx on public.workout_care_reminders (user_id, workout_log_id);

create trigger workout_care_reminders_set_updated_at before update on public.workout_care_reminders
  for each row execute function private.set_updated_at();

alter table public.workout_care_reminders enable row level security;
revoke all on public.workout_care_reminders from anon, authenticated;
grant select, insert, update, delete on public.workout_care_reminders to authenticated;
grant select, insert, update, delete on public.workout_care_reminders to service_role;

create policy "Owner reads" on public.workout_care_reminders
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owner adds" on public.workout_care_reminders
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owner edits" on public.workout_care_reminders
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Owner deletes" on public.workout_care_reminders
  for delete to authenticated using ((select auth.uid()) = user_id);
