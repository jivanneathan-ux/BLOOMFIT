-- What she did today, for her supporter: today's totals only, and only for
-- the switches she has turned on. Food entries, measurements rows, habits by
-- name and anything else personal are never included. The date is hers
-- (private.local_today), not the server's, matching get_shared_summary().
create or replace function public.today_activity()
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
  v_result jsonb;
  v_day record;
  v_completed integer;
  v_seconds integer;
  v_titles jsonb;
  v_sets integer;
  v_volume integer;
  v_badge_titles jsonb;
begin
  select up.* into v_perm
  from public.user_permissions up
  where up.supporter_id = (select auth.uid()) and up.is_active;
  if not found then
    return null;
  end if;

  select p.* into v_owner from public.profiles p where p.id = v_perm.owner_id;
  v_today := private.local_today(v_owner.id);
  v_result := jsonb_build_object('name', v_owner.display_name, 'today', v_today);

  select * into v_day from private.daily_rows(v_owner.id, v_today, v_today) d;

  if v_perm.share_workouts then
    select count(*)::integer, coalesce(sum(l.duration_seconds), 0)::integer
      into v_completed, v_seconds
      from public.workout_logs l
     where l.user_id = v_owner.id and l.status = 'completed' and l.performed_on = v_today;

    select coalesce(jsonb_agg(l.title order by coalesce(l.completed_at, l.started_at)), '[]'::jsonb)
      into v_titles
      from public.workout_logs l
     where l.user_id = v_owner.id and l.status = 'completed' and l.performed_on = v_today;

    select count(*)::integer,
           coalesce(round(sum(case when s.kind = 'strength'
                                   then coalesce(s.reps, 0) * coalesce(s.weight_kg, 0)
                                   else 0 end)), 0)::integer
      into v_sets, v_volume
      from public.workout_set_logs s
     where s.user_id = v_owner.id
       and s.workout_log_id in (
         select l.id from public.workout_logs l
          where l.user_id = v_owner.id and l.status = 'completed' and l.performed_on = v_today
       );

    v_result := v_result || jsonb_build_object('workout', jsonb_build_object(
      'completed', v_completed,
      'titles', v_titles,
      'minutes', round(v_seconds::numeric / 60)::integer,
      'sets', v_sets,
      'volume_kg', v_volume
    ));
  end if;

  if v_perm.share_water then
    v_result := v_result || jsonb_build_object('water', jsonb_build_object(
      'ml', coalesce(v_day.water_ml, 0),
      'goal_ml', v_owner.water_target_ml
    ));
  end if;

  if v_perm.share_nutrition then
    v_result := v_result || jsonb_build_object('nutrition', jsonb_build_object(
      'meals_logged', coalesce(v_day.meals_logged, 0),
      'calories', coalesce(round(v_day.calories), 0)::integer,
      'protein_g', coalesce(round(v_day.protein_g), 0)::integer
    ));
  end if;

  if v_perm.share_habits then
    v_result := v_result || jsonb_build_object('habits', jsonb_build_object(
      'done', coalesce(v_day.habits_done, 0),
      'possible', (
        select count(*)::integer from public.habit_definitions h
         where h.user_id = v_owner.id and h.is_active
      )
    ));
  end if;

  if v_perm.share_weight then
    if exists (
      select 1 from public.body_measurements m
       where m.user_id = v_owner.id and m.measured_on = v_today and m.weight_kg is not null
    ) then
      v_result := v_result || jsonb_build_object('weight', (
        select jsonb_build_object('latest_kg', m.weight_kg, 'measured_on', m.measured_on)
          from public.body_measurements m
         where m.user_id = v_owner.id and m.measured_on = v_today and m.weight_kg is not null
         order by m.measured_on desc limit 1
      ));
    end if;
  end if;

  if v_perm.share_achievements then
    select coalesce(jsonb_agg(a.badge_key order by a.earned_at), '[]'::jsonb)
      into v_badge_titles
      from public.achievements a
     where a.user_id = v_owner.id
       and (a.earned_at at time zone v_owner.timezone)::date = v_today;
    if v_badge_titles <> '[]'::jsonb then
      v_result := v_result || jsonb_build_object('badges_today', v_badge_titles);
    end if;
  end if;

  return v_result;
end;
$$;

revoke all on function public.today_activity() from public, anon, authenticated;
grant execute on function public.today_activity() to authenticated;
