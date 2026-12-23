-- BLOOMFIT 10: nothing typed at sign-up stays behind in the sign-in records
--
-- The sign-up trigger already removes the invitation code and the name. Supabase Auth then
-- writes its own copy back, into the user and into the identity, so both are cleaned on every write.

create or replace function private.forget_sign_up_details()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_table_name = 'identities' then
    new.identity_data := new.identity_data - 'invite_code' - 'display_name';
  else
    new.raw_user_meta_data := new.raw_user_meta_data - 'invite_code' - 'display_name';
  end if;
  return new;
end;
$$;

revoke execute on function private.forget_sign_up_details() from public, anon, authenticated;

create trigger bloomfit_forget_on_user
  before update of raw_user_meta_data on auth.users
  for each row
  when (new.raw_user_meta_data ?| array['invite_code', 'display_name'])
  execute function private.forget_sign_up_details();

create trigger bloomfit_forget_on_identity
  before insert or update of identity_data on auth.identities
  for each row
  when (new.identity_data ?| array['invite_code', 'display_name'])
  execute function private.forget_sign_up_details();
