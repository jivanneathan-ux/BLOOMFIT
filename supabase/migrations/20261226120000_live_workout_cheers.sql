-- Live training presence: an opt-in switch so he can tell when she is
-- mid-workout and cheer her on while she trains. Off until she turns it on.
alter table public.user_permissions
  add column if not exists share_live_workout boolean not null default false;

grant update (share_live_workout) on public.user_permissions to authenticated;

-- The connection summary gains the new switch.
create or replace function public.get_connection()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'permission_id', up.id,
    'partner_name', partner.display_name,
    'linked_at', up.created_at,
    'shares', jsonb_build_object(
      'share_achievements', up.share_achievements,
      'share_workouts', up.share_workouts,
      'share_live_workout', up.share_live_workout,
      'share_habits', up.share_habits,
      'share_water', up.share_water,
      'share_nutrition', up.share_nutrition,
      'share_weight', up.share_weight,
      'share_read_receipts', up.share_read_receipts
    )
  )
  from public.user_permissions up
  join public.profiles partner
    on partner.id = case when up.owner_id = (select auth.uid()) then up.supporter_id else up.owner_id end
  where up.is_active and (select auth.uid()) in (up.owner_id, up.supporter_id)
  limit 1;
$$;

-- Is she training right now? Only answered when she switched live sharing on.
-- The supporter learns the workout title, how long it has been running and how
-- many sets are saved — never the exercises, weights or anything else.
create or replace function public.live_workout()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'session_id', l.id,
    'title', l.title,
    'started_at', l.started_at,
    'performed_on', l.performed_on,
    'minutes', greatest(1, round(extract(epoch from (now() - l.started_at)) / 60)::integer),
    'sets_done', (
      select count(*)::integer from public.workout_set_logs s
      where s.workout_log_id = l.id and s.user_id = l.user_id
    )
  )
  from public.user_permissions up
  join public.workout_logs l on l.user_id = up.owner_id
  where up.supporter_id = (select auth.uid())
    and up.is_active
    and up.share_live_workout
    and l.status = 'in_progress'
    and l.started_at > now() - interval '4 hours'
  order by l.started_at desc
  limit 1;
$$;

revoke all on function public.live_workout() from public, anon, authenticated;
grant execute on function public.live_workout() to authenticated;
