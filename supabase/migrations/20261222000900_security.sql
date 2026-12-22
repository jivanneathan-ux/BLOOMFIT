-- BLOOMFIT 09: row level security, grants, storage
-- Supabase grants new public objects to anon and authenticated by default.
-- Everything is revoked here, then only what the app needs is granted back.

-- ---------------------------------------------------------------------------
-- Tables that belong to exactly one person: four owner-only policies each.
-- The supporter has no policy on any of them, so he can never read a row.
-- ---------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array[
    'saved_foods', 'food_entries', 'meal_plans',
    'workout_plans', 'workout_exercises', 'workout_logs', 'workout_set_logs',
    'body_measurements', 'progress_photos', 'water_logs',
    'habit_definitions', 'habit_logs', 'notification_preferences'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy "Owner reads" on public.%I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "Owner adds" on public.%I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "Owner edits" on public.%I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "Owner deletes" on public.%I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end;
$$;

-- Badges are awarded by refresh_rewards() only.
alter table public.achievements enable row level security;
revoke all on public.achievements from anon, authenticated;
grant select on public.achievements to authenticated;
create policy "Owner reads" on public.achievements
  for select to authenticated using ((select auth.uid()) = user_id);

-- Devices are registered through register_push_device().
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, delete on public.push_subscriptions to authenticated;
create policy "Owner reads" on public.push_subscriptions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owner deletes" on public.push_subscriptions
  for delete to authenticated using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Notes: visible to the sender and the recipient, and nobody else.
-- ---------------------------------------------------------------------------
alter table public.personal_messages enable row level security;
revoke all on public.personal_messages from anon, authenticated;
grant select, delete on public.personal_messages to authenticated;
grant insert (sender_id, recipient_id, kind, title, body) on public.personal_messages to authenticated;

create policy "Sender and recipient read" on public.personal_messages
  for select to authenticated using ((select auth.uid()) in (sender_id, recipient_id));
create policy "Supporter writes to her" on public.personal_messages
  for insert to authenticated with check (
    (select auth.uid()) = sender_id
    and (select private.has_role('supporter'))
    and (recipient_id is null or private.supports(recipient_id))
  );
create policy "Sender and recipient delete" on public.personal_messages
  for delete to authenticated using ((select auth.uid()) in (sender_id, recipient_id));

alter table public.message_states enable row level security;
revoke all on public.message_states from anon, authenticated;
grant select on public.message_states to authenticated;
grant insert (message_id, user_id, read_at, is_favourite) on public.message_states to authenticated;
grant update (read_at, is_favourite) on public.message_states to authenticated;

create policy "Recipient reads" on public.message_states
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Sender sees receipts when shared" on public.message_states
  for select to authenticated using (
    exists (
      select 1 from public.user_permissions up
      where up.owner_id = message_states.user_id
        and up.supporter_id = (select auth.uid())
        and up.is_active and up.share_read_receipts
    )
  );
-- The composite foreign key guarantees the note was really sent to this person.
create policy "Recipient marks" on public.message_states
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Recipient updates" on public.message_states
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Functions: revoke everything, then allow-list.
-- ---------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;

-- Before signing in
grant execute on function public.check_invite(text) to anon, authenticated;

-- Signed in
grant execute on function
  public.daily_summary(date, date),
  public.garden(integer),
  public.workout_rhythm(),
  public.personal_records(),
  public.last_performance(text[]),
  public.habit_history(date, date),
  public.refresh_rewards(),
  public.fill_meal_week(date),
  public.copy_meal_week(date, date),
  public.get_connection(),
  public.get_shared_summary(),
  public.create_supporter_invite(),
  public.accept_supporter_invite(text),
  public.disconnect_partner(),
  public.register_push_device(text, text, text, text),
  public.delete_my_account()
to authenticated;

-- Helpers used by policies and by the functions above. They run as the caller or
-- only answer questions about the caller.
grant execute on function
  private.has_role(public.app_role),
  private.supports(uuid),
  private.local_today(uuid),
  private.daily_rows(uuid, date, date),
  private.daily_points(uuid, date, date),
  private.stage_starts_at(public.growth_stage),
  private.growth_stage(integer),
  private.growth_json(integer),
  private.rhythm(uuid, date),
  private.fill_week(uuid, date)
to authenticated;

-- Scheduled job
grant execute on function public.claim_due_reminders() to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Storage: two private buckets. Files live in a folder named after their owner.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('profile-photos', 'profile-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('progress-photos', 'progress-photos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "BLOOMFIT owner reads photos" on storage.objects
  for select to authenticated using (
    bucket_id in ('profile-photos', 'progress-photos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
create policy "BLOOMFIT owner uploads photos" on storage.objects
  for insert to authenticated with check (
    bucket_id in ('profile-photos', 'progress-photos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );
create policy "BLOOMFIT owner replaces photos" on storage.objects
  for update to authenticated using (
    bucket_id in ('profile-photos', 'progress-photos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  ) with check (
    bucket_id in ('profile-photos', 'progress-photos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and lower(storage.extension(name)) in ('jpg', 'jpeg', 'png', 'webp')
  );
create policy "BLOOMFIT owner deletes photos" on storage.objects
  for delete to authenticated using (
    bucket_id in ('profile-photos', 'progress-photos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
