-- Post-workout aftercare: when she finishes a workout, BLOOMFIT schedules a
-- short caring sequence (shower, eat, water, rest). The steps show as a
-- tick-off card in the app, and arrive as phone nudges when she has switched
-- the "After workouts" reminder on. Rows belong to her alone, like a workout.

alter type public.reminder_kind add value if not exists 'post_workout';
