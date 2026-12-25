-- BLOOMFIT 12: visitors must not be able to seed anyone's food list.
-- seed_restaurant_foods is only ever called by our own security-definer
-- seeding functions (running as the owner), so EXECUTE for anon/authenticated
-- is never needed. It picked up anon EXECUTE from the schema default
-- privileges meant for check_invite when it was created in migration 10.

revoke execute on function private.seed_restaurant_foods(uuid) from public, anon, authenticated;
