# Reminders and notifications

Every reminder is off until she turns it on. There are three levels, and each one works without the next:

1. **Inside the app.** A reminder that came up in the last two hours shows on the home page. No setup needed.
2. **A note arrives.** When her supporter sends a note, her phone can be told at once. Needs the keys below.
3. **Reminders on the phone.** Needs the keys and the schedule.

Notifications never contain anything personal, because lock screens are public.

## Keys

```bash
npx web-push generate-vapid-keys
```

Set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `SUPABASE_SERVICE_ROLE_KEY` and
`CRON_SECRET` in Vercel, for production only, then deploy again. Replacing the VAPID keys later means every
phone has to switch notifications on again.

## Schedule

`/api/reminders` sends what is due. The database calls it every five minutes, because free Vercel plans only
run a schedule once a day. Run this once in the Supabase SQL editor, with your own address and secret:

```sql
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

select vault.create_secret('https://your-app.vercel.app/api/reminders', 'bloomfit_reminders_url');
select vault.create_secret('the same value as CRON_SECRET', 'bloomfit_cron_secret');

select cron.schedule('bloomfit-reminders', '*/5 * * * *', $$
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
$$);
```

- See the last answers: `select status_code, content, created from net._http_response order by created desc limit 5;`
- Stop it: `select cron.unschedule('bloomfit-reminders');`

A reminder is sent at most once for each time, only within thirty minutes of it, and not at all when it is
already done: lunch in the diary, water goal reached, workout finished.

## On an iPhone

iPhones only allow notifications for apps on the home screen (iOS 16.4 or newer):

1. Open the app in Safari, tap _Share_, then _Add to Home Screen_.
2. Open BLOOMFIT from the home screen and sign in.
3. Go to _More > Settings > Reminders_ and tap _Allow notifications_, then _Send a test_.
