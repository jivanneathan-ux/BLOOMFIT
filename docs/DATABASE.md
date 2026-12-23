# Database

Postgres on Supabase. Everything is created by the files in `supabase/migrations`, in order.

| File                             | Contents                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `…000100_foundations`            | Types, `profiles`, `user_permissions`, private invitations                                              |
| `…000200_nutrition`              | `saved_foods`, `food_entries`, `meal_plans`                                                             |
| `…000300_workouts`               | `workout_plans`, `workout_exercises`, `workout_logs`, `workout_set_logs`                                |
| `…000400_progress_and_wellbeing` | `body_measurements`, `progress_photos`, `water_logs`, `habit_definitions`, `habit_logs`, `achievements` |
| `…000500_messages_and_reminders` | `personal_messages`, `message_states`, `notification_preferences`, `push_subscriptions`                 |
| `…000600_summaries_and_rewards`  | Daily totals, flower growth, badges, personal bests, the supporter's summary                            |
| `…000700_starter_content`        | The programme, foods, habits and reminders a new account starts with                                    |
| `…000800_accounts`               | Sign-up by invitation, connecting two accounts, deleting an account, due reminders                      |
| `…000900_security`               | Row level security, permissions and private storage                                                     |
| `20261223…_sign_up_details`      | Keeps the invitation code and the typed name out of the sign-in records                                 |

Every table has a UUID primary key, foreign keys that cascade when an account is deleted, check
constraints for impossible values, indexes for the ways it is read, and `created_at` / `updated_at`.

## Ideas worth knowing

- **Dates are hers.** "Today" is worked out in the time zone in her profile, never the server's.
- **History never changes.** A finished workout keeps a copy of its exercises, and a diary entry keeps its
  own numbers. Editing the plan or a saved food later does not rewrite the past.
- **Totals are generated.** `food_entries.total_calories` and its siblings are computed by the database, so
  they always match the servings.
- **Every child row carries `user_id`**, and foreign keys include it. A row can never point at someone else's.
- **The `private` schema is not reachable through the API.** It holds invitations and helper functions.

## Flower growth

| What she does                            | Points                    |
| ---------------------------------------- | ------------------------- |
| Finishing a workout                      | 12, for up to two a day   |
| Logging meals                            | 2 for each of three meals |
| Reaching her protein target (90% counts) | 4                         |
| Reaching her water goal, or half of it   | 4, or 2                   |
| Each habit, up to ten                    | 1                         |
| Each recovery habit, up to three         | 1 extra                   |

Sprout starts at 15 points in a month, growing plant at 90, flower bud at 210, full bloom at 360. Points are
never taken away. Workout streaks count weeks with at least three sessions, so rest days never break them.

If you change these numbers, change `private.daily_points()` and `private.stage_starts_at()` together with
`src/lib/rewards.ts` and `src/lib/data/rewards.ts`.

## Changing the schema

1. Add a new file: `npx supabase migration new what_changes`. Never edit one that has been applied.
2. New tables and functions are open to everyone by default on Supabase. In the same file, enable row level
   security, revoke everything from `anon` and `authenticated`, and grant back only what is needed.
3. Try it: `npx supabase db reset`, then `npm run test:db`.
4. Update the types:
   `npx supabase gen types --local --schema public > src/lib/supabase/database.types.ts`
5. Apply it to the hosted project: `npx supabase link`, then `npx supabase db push`.
