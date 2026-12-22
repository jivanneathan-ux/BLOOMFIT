-- BLOOMFIT 05: "A Little Note From You", reminder preferences and push devices

-- recipient_id is empty only while the supporter is waiting for her to join.
-- Those notes are delivered automatically the moment the two accounts are linked.
create table public.personal_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid references public.profiles (id) on delete cascade,
  kind public.message_kind not null default 'encouragement',
  title text check (char_length(title) <= 120),
  body text not null check (char_length(btrim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint personal_messages_distinct_people check (recipient_id is null or recipient_id <> sender_id),
  constraint personal_messages_recipient_key unique (id, recipient_id)
);

create index personal_messages_recipient_idx on public.personal_messages (recipient_id, created_at desc);
create index personal_messages_sender_idx on public.personal_messages (sender_id, created_at desc);

-- Kept apart from the message so that "read" and "saved" stay hers to share or not.
create table public.message_states (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  read_at timestamptz,
  is_favourite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- user_id is part of the key on purpose: with message_id alone, the sender could
  -- tell from a "duplicate" error that a note had been read.
  constraint message_states_once_per_reader unique (message_id, user_id),
  constraint message_states_recipient_fk foreign key (message_id, user_id)
    references public.personal_messages (id, recipient_id) on delete cascade
);

create index message_states_user_idx on public.message_states (user_id);

create table public.notification_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.reminder_kind not null,
  is_enabled boolean not null default false,
  times time[] not null default '{}' check (cardinality(times) <= 8),
  days smallint[] not null default '{1,2,3,4,5,6,7}'
    check (days <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[] and cardinality(days) between 1 and 7),
  last_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notification_preferences_one_per_kind unique (user_id, kind)
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) between 1 and 300),
  auth_key text not null check (char_length(auth_key) between 1 and 200),
  user_agent text check (char_length(user_agent) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

create trigger personal_messages_set_updated_at before update on public.personal_messages
  for each row execute function private.set_updated_at();
create trigger message_states_set_updated_at before update on public.message_states
  for each row execute function private.set_updated_at();
create trigger notification_preferences_set_updated_at before update on public.notification_preferences
  for each row execute function private.set_updated_at();
create trigger push_subscriptions_set_updated_at before update on public.push_subscriptions
  for each row execute function private.set_updated_at();
