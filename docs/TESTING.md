# Tests

| Command             | What it covers                                                                                                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `npm run test:unit` | Nutrition, workouts, progress and dates                                                                            |
| `npm run test:db`   | The real migrations in an embedded Postgres: every policy, tried as her, as him, as a stranger and as another pair |
| `npm run test:e2e`  | The app in a browser                                                                                               |

The first two need nothing but `npm install`.

## End to end

```bash
npx playwright install chromium
npx supabase start          # with .env.local pointing at it, see SETUP.md
npm run test:e2e
```

This builds the app, registers two new accounts by invitation, uses every feature on a phone-sized screen and
deletes both accounts at the end. The files build on each other, so they run in order. Every page is also
checked for sideways scrolling and against WCAG 2.1 AA, on a phone, on a desktop and in lavender night mode.

| Variable           | Default                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `E2E_BASE_URL`     | Starts the app itself. Set it to test one that is already running                          |
| `E2E_DATABASE_URL` | `postgresql://postgres:postgres@127.0.0.1:54322/postgres`                                  |
| `E2E_ALLOW_REMOTE` | Has to be `true` before anything but a local database is used. Never point it at real data |
