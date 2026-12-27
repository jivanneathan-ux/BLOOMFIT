-- Pinky's saved outfit: the pieces she chose in the dressing room.
-- 'bow' outfit and 'none' elsewhere reproduce her pre-wardrobe look, so
-- existing accounts need no backfill.

alter table public.profiles
  add column panda_hat text not null default 'none'
    check (panda_hat in ('none', 'party', 'crown', 'cap', 'beanie', 'sunhat', 'cat-ears', 'flower-crown')),
  add column panda_glasses text not null default 'none'
    check (panda_glasses in ('none', 'round', 'sunglasses', 'hearts', 'stars')),
  add column panda_outfit text not null default 'bow'
    check (panda_outfit in ('bow', 'none', 'medal', 'scarf', 'dress', 'cape', 'hoodie', 'pyjamas', 'tuxedo')),
  add column panda_prop text not null default 'none'
    check (panda_prop in ('none', 'balloon', 'cupcake', 'wand', 'icecream', 'plush'));

-- Signed-in users may update only their own row (RLS below), but the table
-- grant itself was never given: authenticated had SELECT only, so every
-- profile save (edit profile, display name, targets) was denied. Grant
-- UPDATE on just the columns those screens write; RLS keeps rows own-only.
grant update (
  panda_hat, panda_glasses, panda_outfit, panda_prop,
  display_name, age, height_cm, start_weight_kg, goal_weight_kg,
  workplace, gym, lifestyle_note, primary_goal, objectives,
  training_days_target, calorie_target, protein_target_g, carbs_target_g,
  fat_target_g, water_target_ml, breakfast_budget, lunch_budget,
  dinner_budget, daily_budget, weekly_budget, theme
) on public.profiles to authenticated;
