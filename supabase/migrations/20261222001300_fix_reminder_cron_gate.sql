-- BLOOMFIT 13: scheduled notes must be able to wake the reminders endpoint.
-- The old gate (migration 8) only called the endpoint when some reminder kind
-- other than new_note was enabled, so a supporter schedule note could never be
-- announced on its own. The gate now also opens when a scheduled note is due.
-- Applied to hosted Supabase on 2026-12-25 via cron.alter_job(1, ...).

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.alter_job(jobid, command := $cmd$
      select net.http_post(
        url := (select decrypted_secret from vault.decrypted_secrets where name = 'bloomfit_reminders_url'),
        headers := jsonb_build_object(
          'authorization',
          'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'bloomfit_cron_secret')
        ),
        timeout_milliseconds := 20000
      )
      where exists (select 1 from public.push_subscriptions)
        and (
          exists (select 1 from public.notification_preferences where is_enabled)
          or exists (
            select 1 from public.personal_messages
            where notified_at is null and recipient_id is not null and deliver_at <= now()
          )
        )
    $cmd$)
    from cron.job
    where jobid = 1;
  end if;
end;
$$;
