-- BLOOMFIT 11: scheduled notes
-- A supporter can write a note now and choose when it reaches her letterbox.
-- deliver_at is when it becomes visible to her; notified_at is stamped by the
-- cron route once the due-note push has been claimed, so it is only sent once.

alter table public.personal_messages
  add column deliver_at timestamptz not null default now(),
  add column notified_at timestamptz;

create index personal_messages_due_idx
  on public.personal_messages (deliver_at)
  where notified_at is null and recipient_id is not null;

-- The supporter may set the delivery time, and may only stamp notified_at on a
-- note that is already due (the immediate-send path does this to stop a second
-- push from the cron route).
grant insert (sender_id, recipient_id, kind, title, body, deliver_at, notified_at)
  on public.personal_messages to authenticated;

drop policy if exists "Supporter writes to her" on public.personal_messages;
create policy "Supporter writes to her" on public.personal_messages
  for insert to authenticated with check (
    (select auth.uid()) = sender_id
    and (select private.has_role('supporter'))
    and (recipient_id is null or private.supports(recipient_id))
    and (notified_at is null or deliver_at <= now())
  );

-- She only sees a note once its delivery time has arrived; the sender always can.
drop policy if exists "Sender and recipient read" on public.personal_messages;
create policy "Sender and recipient read" on public.personal_messages
  for select to authenticated using (
    (select auth.uid()) = sender_id
    or ((select auth.uid()) = recipient_id and deliver_at <= now())
  );
