# Running BLOOMFIT on your computer

You need Node.js 22 or newer. For a local database you also need Docker.

## 1. Install

```bash
npm install
cp .env.example .env.local
```

## 2. Choose a database

**A local one (recommended for development).** Nothing you do here touches real data.

```bash
npx supabase start        # applies every file in supabase/migrations
npx supabase status       # shows the URL and the keys
```

Put the API URL and the anon (or publishable) key into `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=…
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

**The hosted one.** Use the values from _Supabase > Project Settings_. Emails then link to
`http://localhost:3000`, so add `http://localhost:3000/**` to _Authentication > URL Configuration >
Redirect URLs_ while you develop.

## 3. Create the two invitations

Nobody can sign up without an invitation. Open the SQL editor (locally: <http://127.0.0.1:54323>) and run
[`supabase/private/starter-profile.example.sql`](../supabase/private/starter-profile.example.sql).
It returns two codes, once: one for her account and one for her supporter.

For real details, copy that file to `starter-profile.sql` first. Git ignores the copy.

## 4. Start

```bash
npm run dev
```

Open <http://localhost:3000> and choose _I have an invitation_.

To try it on a phone in the same network, set `DEV_ORIGINS` in `.env.local` to your computer's address
(for example `192.168.1.20`) and open `http://192.168.1.20:3000`.

## Environment variables

| Name                            | Needed | Secret  | What it does                                                      |
| ------------------------------- | ------ | ------- | ----------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`      | yes    | no      | Address of the Supabase project                                   |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes    | no      | The anon or publishable key. Row level security protects the data |
| `NEXT_PUBLIC_SITE_URL`          | yes    | no      | Where links in emails point                                       |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`  | no     | no      | Identifies the app to push services                               |
| `VAPID_PRIVATE_KEY`             | no     | **yes** | Signs notifications                                               |
| `VAPID_SUBJECT`                 | no     | no      | A contact for push services: `mailto:` or `https://`              |
| `SUPABASE_SERVICE_ROLE_KEY`     | no     | **yes** | Only used on the server, only to send notifications               |
| `CRON_SECRET`                   | no     | **yes** | Lets the reminder schedule in                                     |
| `DEV_ORIGINS`                   | no     | no      | Development only: other hosts that may open the dev server        |
| `ALLOW_INSECURE_COOKIES`        | no     | no      | Development only: try a production build over plain http          |

Without the optional ones, everything works and reminders appear inside the app.

## Scripts

| Command                          | What it does                                             |
| -------------------------------- | -------------------------------------------------------- |
| `npm run dev`                    | Development server                                       |
| `npm run build`, `npm run start` | Production build, and serving it                         |
| `npm run check`                  | Lint, types, unit tests and database tests               |
| `npm run test:e2e`               | The whole app in a browser, see [TESTING.md](TESTING.md) |
| `node scripts/make-icons.mjs`    | Draws the app icons again                                |
