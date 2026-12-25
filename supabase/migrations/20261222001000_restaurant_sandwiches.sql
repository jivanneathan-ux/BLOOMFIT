-- BLOOMFIT 10: restaurant sandwiches and burgers in the food log
-- Malaysian menu favourites from McDonald's, Subway, Nando's and KFC.
-- Values are for the single sandwich only (no sides or drinks), are rough
-- estimates flagged as approximate, and can be edited or corrected in the app.
-- Prices are rough ringgit estimates for one sandwich.

create or replace function private.seed_restaurant_foods(p_user uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  insert into public.saved_foods (
    user_id, name, category, meal_type, serving_label,
    calories, protein_g, carbs_g, fat_g, price_rm, image_key, is_approximate, is_starter
  )
  select p_user, f.name, f.category, f.meal_type::public.meal_slot, f.serving_label,
         f.calories, f.protein_g, f.carbs_g, f.fat_g, f.price_rm, f.image_key, true, true
  from (
    values
      -- McDonald's Malaysia
      ('McDonald''s Beefburger', 'McDonald''s', 'lunch', '1 burger', 264, 13, 30, 9, 6.50, 'brand-burger'),
      ('McDonald''s Cheeseburger', 'McDonald''s', 'lunch', '1 burger', 300, 16, 31, 12, 7.50, 'brand-burger'),
      ('McDonald''s Double Cheeseburger', 'McDonald''s', 'lunch', '1 burger', 455, 26, 33, 22, 9.90, 'brand-burger'),
      ('McDonald''s Big Mac', 'McDonald''s', 'lunch', '1 burger', 510, 26, 45, 25, 13.00, 'brand-burger'),
      ('McDonald''s Filet-O-Fish', 'McDonald''s', 'lunch', '1 burger', 341, 15, 40, 13, 9.90, 'brand-burger'),
      ('McDonald''s McChicken', 'McDonald''s', 'lunch', '1 burger', 405, 15, 45, 19, 9.90, 'brand-crispy-chicken-burger'),
      ('McDonald''s GCB Grilled Chicken Burger', 'McDonald''s', 'lunch', '1 burger', 400, 22, 38, 18, 13.90, 'brand-crispy-chicken-burger'),
      ('McDonald''s Spicy Chicken McDeluxe', 'McDonald''s', 'lunch', '1 burger', 560, 23, 52, 28, 14.90, 'brand-crispy-chicken-burger'),
      -- Subway Malaysia, 6-inch subs
      ('Subway Chicken Teriyaki 6-inch', 'Subway', 'lunch', '6-inch sub', 370, 28, 46, 8, 14.85, 'brand-sub'),
      ('Subway Roasted Chicken 6-inch', 'Subway', 'lunch', '6-inch sub', 320, 27, 44, 6, 14.85, 'brand-sub'),
      ('Subway Chicken Slice 6-inch', 'Subway', 'lunch', '6-inch sub', 320, 22, 44, 7, 14.40, 'brand-sub'),
      ('Subway Spicy Mayo Chicken 6-inch', 'Subway', 'lunch', '6-inch sub', 430, 27, 47, 14, 15.60, 'brand-sub'),
      ('Subway Tuna 6-inch', 'Subway', 'lunch', '6-inch sub', 470, 24, 42, 23, 14.85, 'brand-sub'),
      ('Subway Egg Mayo 6-inch', 'Subway', 'lunch', '6-inch sub', 440, 20, 44, 20, 13.90, 'brand-sub'),
      ('Subway Italian B.M.T. 6-inch', 'Subway', 'lunch', '6-inch sub', 450, 25, 45, 20, 16.15, 'brand-sub'),
      ('Subway Meatball Marinara 6-inch', 'Subway', 'lunch', '6-inch sub', 480, 22, 54, 20, 16.15, 'brand-sub'),
      ('Subway Veggie Delite 6-inch', 'Subway', 'lunch', '6-inch sub', 240, 9, 44, 3, 12.90, 'brand-sub'),
      -- Nando's Malaysia
      ('Nando''s Crispy Cheese Burger', 'Nando''s', 'lunch', '1 burger', 640, 34, 52, 32, 26.50, 'brand-crispy-chicken-burger'),
      ('Nando''s Crispy Chicken Burger', 'Nando''s', 'lunch', '1 burger', 560, 32, 50, 26, 21.90, 'brand-crispy-chicken-burger'),
      ('Nando''s Grilled Chicken Burger', 'Nando''s', 'lunch', '1 burger', 455, 38, 49, 11, 23.90, 'brand-crispy-chicken-burger'),
      ('Nando''s Nandoca''s Choice Burger', 'Nando''s', 'lunch', '1 burger', 520, 36, 52, 18, 22.50, 'brand-crispy-chicken-burger'),
      ('Nando''s Chicken Caesar Wrap', 'Nando''s', 'lunch', '1 wrap', 590, 35, 58, 22, 19.90, 'chicken-wrap'),
      ('Nando''s Chicken Pita', 'Nando''s', 'lunch', '1 pitta', 500, 37, 47, 17, 18.50, 'brand-pitta'),
      ('Nando''s Veggie Burger', 'Nando''s', 'lunch', '1 burger', 553, 18, 58, 28, 26.50, 'brand-burger'),
      -- KFC Malaysia
      ('KFC Crispy Fillet Burger', 'KFC', 'lunch', '1 burger', 410, 18, 39, 20, 10.90, 'brand-crispy-chicken-burger'),
      ('KFC Colonel Classic Burger', 'KFC', 'lunch', '1 burger', 406, 16, 46, 18, 10.90, 'brand-crispy-chicken-burger'),
      ('KFC Colonel Stacker Burger', 'KFC', 'lunch', '1 burger', 573, 28, 56, 26, 14.90, 'brand-crispy-chicken-burger'),
      ('KFC Zinger Classic Burger', 'KFC', 'lunch', '1 burger', 573, 24, 49, 31, 13.90, 'brand-crispy-chicken-burger'),
      ('KFC Zinger Cheezy Burger', 'KFC', 'lunch', '1 burger', 551, 24, 50, 28, 14.90, 'brand-crispy-chicken-burger'),
      ('KFC Zinger Cheezilla Burger', 'KFC', 'lunch', '1 burger', 733, 36, 59, 38, 16.90, 'brand-crispy-chicken-burger'),
      ('KFC Cheezy Twister', 'KFC', 'lunch', '1 wrap', 525, 17, 50, 29, 11.90, 'chicken-wrap'),
      ('KFC Hot and Zesty Twister', 'KFC', 'lunch', '1 wrap', 470, 25, 48, 21, 10.90, 'chicken-wrap')
  ) as f (name, category, meal_type, serving_label, calories, protein_g, carbs_g, fat_g, price_rm, image_key)
  where not exists (
    select 1 from public.saved_foods s
    where s.user_id = p_user and lower(s.name) = lower(f.name)
  );
$$;

-- New primary accounts get the restaurant list with the rest of the starter set.
create or replace function private.seed_starter_content(p_user uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform private.seed_workout_programme(p_user);
  perform private.seed_foods(p_user);
  perform private.seed_restaurant_foods(p_user);
  perform private.seed_habits(p_user);
  perform private.seed_reminders(p_user);
  perform private.fill_week(p_user, date_trunc('week', private.local_today(p_user))::date);
end;
$$;

-- Existing primary accounts gain any restaurant foods they do not already have.
do $$
declare
  v_user uuid;
begin
  for v_user in
    select p.id from public.profiles p where p.role = 'primary'::public.app_role
  loop
    perform private.seed_restaurant_foods(v_user);
  end loop;
end;
$$;
