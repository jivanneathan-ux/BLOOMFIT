# BLOOMFIT 🌸

**Bloom into your strongest self.**

A private wellness app for one person, made as a gift. It brings together meals, workouts, measurements,
water, habits and little notes from someone who loves her. No guilt, no red numbers, no streaks that punish a
rest day.

<p>
  <img src="docs/images/home.webp" width="24%" alt="The home page with a greeting, a flower and today's numbers">
  <img src="docs/images/meals.webp" width="24%" alt="The weekly meal planner with prices">
  <img src="docs/images/workout.webp" width="24%" alt="A workout in progress">
  <img src="docs/images/garden.webp" width="24%" alt="The monthly flower in full bloom">
</p>

_The screenshots show an invented person._

## What is inside

- **Nutrition.** A diary with calories, protein, carbs and fat, saved foods and her own corrections
- **Meal planner.** Monday to Sunday, a budget in ringgit, one tap into the diary, a GrabFood search
- **Workouts.** An editable programme, a player with rest timers, weights carried forward, personal bests.
  Sets survive a lost signal
- **Progress.** Measurements with a calm trend line, private photos, weekly and monthly summaries
- **Water and habits.** One tap each, with flowers instead of check marks
- **Garden.** A flower that grows through the month and never shrinks
- **Pinky.** A little pink panda companion for welcomes, water, meals, workouts, notes and rest
- **A Little Note From You 💌** Her supporter writes — now, or scheduled for a chosen day — she reads and keeps the ones she loves
- **Reminders.** All optional, inside the app or on the phone
- **Installable.** Works from the home screen, with a soft lavender night mode

## Private by design

Two accounts, by invitation only. Her diary, photos and measurements are hers alone, and the database enforces
it. Her supporter sees totals she switches on, one by one. She can download a copy of her records from Settings
any time. [How it works](docs/SECURITY.md)

Personal details never belong in this repository. They are typed into the app, or preloaded straight into the
private database.

## Start

```bash
npm install
cp .env.example .env.local   # then fill in the Supabase values
npm run dev
```

The full steps, including a local database, are in [docs/SETUP.md](docs/SETUP.md).

## Guides

|                                        |                                                             |
| -------------------------------------- | ----------------------------------------------------------- |
| [Setup](docs/SETUP.md)                 | Running it on your computer, environment variables, scripts |
| [Deployment](docs/DEPLOYMENT.md)       | Supabase, Vercel, automatic deployments, previews, email    |
| [Database](docs/DATABASE.md)           | Tables, ideas behind them, how to change the schema         |
| [Security](docs/SECURITY.md)           | Accounts, row level security, sharing, photo storage        |
| [Notifications](docs/NOTIFICATIONS.md) | Reminders on her phone                                      |
| [Tests](docs/TESTING.md)               | Unit, database and browser tests                            |

## Built with

Next.js, React, TypeScript, Tailwind CSS, Radix UI in the style of shadcn/ui, Framer Motion, Recharts and
Lucide, on Supabase (Postgres, Auth, Storage) and Vercel.

```
src/app          pages: (auth), (app) for her, (player) for a workout, supporter
src/components   one folder per part of the app, ui for the shared pieces
src/lib/data     everything that reads from the database
src/lib/actions  everything that changes something
src/lib          calculations, validation and dates, without any database access
supabase         migrations and local settings
tests            unit, db and e2e
```

Nutrition values and prices are rough estimates that she can correct. BLOOMFIT is not medical advice.
