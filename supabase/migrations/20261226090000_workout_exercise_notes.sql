-- Per-exercise reminders written during (or just after) a workout,
-- keyed by exercise position within the session: {"0": "Seat on 4"}.
alter table public.workout_logs
  add column if not exists exercise_notes jsonb not null default '{}'::jsonb,
  add constraint workout_logs_exercise_notes_object
    check (jsonb_typeof(exercise_notes) = 'object');
