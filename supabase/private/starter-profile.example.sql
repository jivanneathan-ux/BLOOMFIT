-- Creates the two linked invitations. Everything below is an invented example.
--
-- 1. Copy this file to starter-profile.sql (git ignores it) and fill in the real details.
-- 2. Run it in the Supabase SQL editor.
-- 3. The two codes appear in the result, once. Only their hashes are stored.
--
-- The details wait in the private schema until she signs up, move into her profile, and
-- are then erased from the invitation. Every key is optional.
with pair as materialized (
  select gen_random_uuid() as id
)
select
  private.create_invite(
    'primary',
    jsonb_build_object(
      'display_name', 'Rosie 🌷',
      'age', 29,
      'height_cm', 160,
      'start_weight_kg', 60,
      'goal_weight_kg', 56,
      'workplace', 'The Greenhouse',
      'gym', 'Petal Gym',
      'lifestyle_note', 'Mostly sitting during the day',
      'primary_goal', 'Body recomposition',
      'objectives', jsonb_build_array('Stronger legs', 'Better waist definition'),
      'training_days_target', 6,
      'calorie_target', 1650,
      'protein_target_g', 110,
      'carbs_target_g', 175,
      'fat_target_g', 55,
      'water_target_ml', 2000,
      'breakfast_budget', 17,
      'lunch_budget', 30,
      'dinner_budget', 30,
      'daily_budget', 77,
      'weekly_budget', 539
    ),
    pair.id,
    'For her',
    interval '30 days'
  ) as code_for_her,
  private.create_invite('supporter', '{}'::jsonb, pair.id, 'For her supporter', interval '30 days') as code_for_her_supporter
from pair;
