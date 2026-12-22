-- BLOOMFIT 08: sign-up, linking the two accounts, and leaving

-- Activates the link and hands over any notes that were waiting for her.
create or replace function private.link_accounts(p_owner uuid, p_supporter uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  insert into public.user_permissions (owner_id, supporter_id)
  values (p_owner, p_supporter)
  on conflict on constraint user_permissions_pair_key do update set
    is_active = true,
    share_achievements = false, share_workouts = false, share_habits = false, share_water = false,
    share_nutrition = false, share_weight = false, share_read_receipts = false;

  update public.personal_messages
  set recipient_id = p_owner
  where sender_id = p_supporter and recipient_id is null;
end;
$$;

-- Runs inside the sign-up transaction: without a valid invitation the account is
-- never created. That keeps BLOOMFIT to the two people it was made for.
create or replace function private.handle_new_user()
returns trigger
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_invite private.invites;
  v_details jsonb;
  v_partner uuid;
  v_typed_name text := nullif(btrim(left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 60)), '');
begin
  select i.* into v_invite
  from private.invites i
  where i.code_hash = private.hash_code(new.raw_user_meta_data ->> 'invite_code')
    and i.claimed_at is null
    and (i.expires_at is null or i.expires_at > now())
  for update;

  if not found then
    raise exception 'A valid BLOOMFIT invitation is required' using errcode = 'P0001';
  end if;

  v_details := v_invite.starter;

  insert into public.profiles (
    id, role, display_name, age, height_cm, start_weight_kg, goal_weight_kg, workplace, gym, lifestyle_note,
    primary_goal, objectives, training_days_target, calorie_target, protein_target_g, carbs_target_g, fat_target_g,
    water_target_ml, breakfast_budget, lunch_budget, dinner_budget, daily_budget, weekly_budget, timezone
  )
  values (
    new.id,
    v_invite.role,
    coalesce(v_typed_name, nullif(btrim(v_details ->> 'display_name'), ''), 'Lovely'),
    (v_details ->> 'age')::smallint,
    (v_details ->> 'height_cm')::numeric,
    (v_details ->> 'start_weight_kg')::numeric,
    (v_details ->> 'goal_weight_kg')::numeric,
    v_details ->> 'workplace',
    v_details ->> 'gym',
    v_details ->> 'lifestyle_note',
    v_details ->> 'primary_goal',
    coalesce(
      (select array_agg(o.value) from jsonb_array_elements_text(
        case when jsonb_typeof(v_details -> 'objectives') = 'array' then v_details -> 'objectives' else '[]'::jsonb end
      ) as o (value)),
      '{}'
    ),
    coalesce((v_details ->> 'training_days_target')::smallint, 5),
    coalesce((v_details ->> 'calorie_target')::integer, 1650),
    coalesce((v_details ->> 'protein_target_g')::integer, 110),
    coalesce((v_details ->> 'carbs_target_g')::integer, 175),
    coalesce((v_details ->> 'fat_target_g')::integer, 55),
    coalesce((v_details ->> 'water_target_ml')::integer, 2000),
    coalesce((v_details ->> 'breakfast_budget')::numeric, 17),
    coalesce((v_details ->> 'lunch_budget')::numeric, 30),
    coalesce((v_details ->> 'dinner_budget')::numeric, 30),
    coalesce((v_details ->> 'daily_budget')::numeric, 77),
    coalesce((v_details ->> 'weekly_budget')::numeric, 539),
    coalesce(nullif(v_details ->> 'timezone', ''), 'Asia/Kuala_Lumpur')
  );

  -- The personal details now live only in her own profile row.
  update private.invites
  set claimed_by = new.id, claimed_at = now(), starter = '{}'::jsonb
  where id = v_invite.id;

  update auth.users
  set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) - 'invite_code' - 'display_name'
  where id = new.id;

  if v_invite.role = 'primary' then
    perform private.seed_starter_content(new.id);
  end if;

  if v_invite.role = 'supporter' and v_invite.owner_id is not null then
    perform private.link_accounts(v_invite.owner_id, new.id);
  elsif v_invite.pair_id is not null then
    select p.id into v_partner
    from private.invites i
    join public.profiles p on p.id = i.claimed_by
    where i.pair_id = v_invite.pair_id and i.id <> v_invite.id and i.role <> v_invite.role
    order by i.claimed_at desc
    limit 1;

    if v_partner is not null then
      if v_invite.role = 'primary' then
        perform private.link_accounts(new.id, v_partner);
      else
        perform private.link_accounts(v_partner, new.id);
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger bloomfit_on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- Lets the sign-up page greet each person properly. Reveals nothing but the role.
create or replace function public.check_invite(p_code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select jsonb_build_object('valid', true, 'role', i.role)
     from private.find_open_invite(p_code) i where i.id is not null),
    jsonb_build_object('valid', false, 'role', null)
  );
$$;

-- Who am I linked to? Shares a first name and the sharing switches, nothing else.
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

-- She can invite a supporter herself. A new code replaces any unused one.
create or replace function public.create_supporter_invite()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_code text := private.new_code();
begin
  if not private.has_role('primary') then
    raise exception 'Only the primary account can invite a supporter' using errcode = '42501';
  end if;
  if exists (select 1 from public.user_permissions up where up.owner_id = v_user and up.is_active) then
    raise exception 'A supporter is already connected' using errcode = '23505';
  end if;

  delete from private.invites i where i.owner_id = v_user and i.claimed_at is null;
  insert into private.invites (code_hash, role, owner_id, label, expires_at)
  values (private.hash_code(v_code), 'supporter', v_user, 'Created in the app', now() + interval '7 days');
  return v_code;
end;
$$;

-- For a supporter who already has an account and was given a new code.
create or replace function public.accept_supporter_invite(p_code text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_invite private.invites;
begin
  if not private.has_role('supporter') then
    raise exception 'Only a supporter account can use this code' using errcode = '42501';
  end if;
  if exists (select 1 from public.user_permissions up where up.supporter_id = v_user and up.is_active) then
    raise exception 'You are already connected' using errcode = '23505';
  end if;

  select i.* into v_invite
  from private.invites i
  where i.code_hash = private.hash_code(p_code)
    and i.role = 'supporter' and i.owner_id is not null and i.claimed_at is null
    and (i.expires_at is null or i.expires_at > now())
  for update;
  if not found then
    return false;
  end if;

  update private.invites set claimed_by = v_user, claimed_at = now() where id = v_invite.id;
  perform private.link_accounts(v_invite.owner_id, v_user);
  return true;
end;
$$;

-- Either person can end the connection. All sharing stops immediately.
create or replace function public.disconnect_partner()
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.user_permissions up
  set is_active = false,
      share_achievements = false, share_workouts = false, share_habits = false, share_water = false,
      share_nutrition = false, share_weight = false, share_read_receipts = false
  where up.is_active and (select auth.uid()) in (up.owner_id, up.supporter_id);
$$;

-- Registers this device for push. One endpoint belongs to one account at a time.
create or replace function public.register_push_device(p_endpoint text, p_p256dh text, p_auth_key text, p_user_agent text)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth_key, user_agent)
  values ((select auth.uid()), p_endpoint, p_p256dh, p_auth_key, left(p_user_agent, 300))
  on conflict (endpoint) do update set
    user_id = excluded.user_id, p256dh = excluded.p256dh, auth_key = excluded.auth_key, user_agent = excluded.user_agent;
end;
$$;

-- Deletes the signed-in account and, through cascades, everything it owns.
-- The app removes the photo files through the Storage API first.
create or replace function public.delete_my_account()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
begin
  if v_user is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if exists (
    select 1 from storage.objects o
    where o.bucket_id in ('profile-photos', 'progress-photos')
      and (storage.foldername(o.name))[1] = v_user::text
  ) then
    raise exception 'Photos must be removed before the account' using errcode = '55000';
  end if;
  delete from auth.users u where u.id = v_user;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reminders. Called by the app's scheduled job with the service role only.
-- ---------------------------------------------------------------------------
create or replace function private.reminder_is_done(p_user uuid, p_kind public.reminder_kind, p_day date)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_kind in ('breakfast', 'lunch', 'dinner') then exists (
      select 1 from public.food_entries f
      where f.user_id = p_user and f.logged_on = p_day and f.meal_type::text = p_kind::text
    )
    when p_kind = 'water' then coalesce(
      (select sum(w.amount_ml) from public.water_logs w where w.user_id = p_user and w.logged_on = p_day), 0
    ) >= (select p.water_target_ml from public.profiles p where p.id = p_user)
    when p_kind = 'gym' then exists (
      select 1 from public.workout_logs l
      where l.user_id = p_user and l.performed_on = p_day and l.status = 'completed'
    ) or exists (
      select 1 from public.workout_plans w
      where w.user_id = p_user and w.weekday = extract(isodow from p_day) and w.intensity = 'rest'
    )
    when p_kind = 'weekly_measurement' then exists (
      select 1 from public.body_measurements m where m.user_id = p_user and m.measured_on > p_day - 5
    )
    else false
  end;
$$;

-- Marks what is due as sent and returns who to notify. A reminder is only due for
-- thirty minutes after its time, so an outage never causes a flood of old ones.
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
    where np.is_enabled and np.kind <> 'new_note'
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
