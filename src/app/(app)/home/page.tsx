import type { Metadata } from "next";
import { Suspense } from "react";
import { Hero } from "@/components/dashboard/hero";
import { MealsCard } from "@/components/dashboard/meals-card";
import { NoteCard } from "@/components/dashboard/note-card";
import { NudgeCard } from "@/components/dashboard/nudge-card";
import { WeekCard } from "@/components/dashboard/week-card";
import { WelcomeCard } from "@/components/dashboard/welcome-card";
import { WorkoutCard } from "@/components/dashboard/workout-card";
import { HomeSkeleton } from "@/components/dashboard/home-skeleton";
import { HabitBed } from "@/components/habits/habit-bed";
import { CalorieCard } from "@/components/nutrition/calorie-card";
import { WaterCard } from "@/components/water/water-card";
import { requirePrimary } from "@/lib/auth/viewer";
import { getDiary, getPlannedMeals, targetsOf } from "@/lib/data/nutrition";
import { getUnreadNotes } from "@/lib/data/notes";
import { getAvatarUrl } from "@/lib/data/progress";
import { getBadges, getGarden } from "@/lib/data/rewards";
import { pandaLookOf } from "@/lib/panda-look";
import { accessoryForBadges } from "@/lib/panda-mood";
import { getNudge } from "@/lib/data/settings";
import { getDailySummary, summarisePeriod } from "@/lib/data/summary";
import { getHabits } from "@/lib/data/wellbeing";
import { getActiveSession, getWeek } from "@/lib/data/workouts";
import { weekDates } from "@/lib/dates";

export const metadata: Metadata = { title: "Home" };

export default function HomePage() {
  return (
    <Suspense fallback={<HomeSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const viewer = await requirePrimary();
  const { today } = viewer;
  const week = weekDates(today);
  const [avatarUrl, garden, earned, days, diary, planned, workoutWeek, active, habits, unread] =
    await Promise.all([
      getAvatarUrl(viewer),
      getGarden(viewer),
      getBadges(viewer),
      getDailySummary(viewer, week[0], week[6]),
      getDiary(viewer, today),
      getPlannedMeals(viewer, today, today),
      getWeek(viewer, today),
      getActiveSession(viewer),
      getHabits(viewer),
      getUnreadNotes(viewer),
    ]);
  const targets = targetsOf(viewer);
  const stats = summarisePeriod(days, {
    today,
    activeHabits: habits.length,
    proteinTarget: targets.protein_g,
    waterTarget: targets.water_ml,
  });

  const water = days.find((day) => day.day === today)?.water_ml ?? 0;
  const workoutDay = workoutWeek.find((day) => day.date === today);
  const eaten = new Set(diary.entries.map((entry) => entry.meal_type));
  const nudge = await getNudge(viewer, {
    breakfast: eaten.has("breakfast"),
    lunch: eaten.has("lunch"),
    dinner: eaten.has("dinner"),
    water: water >= targets.water_ml,
    gym:
      !workoutDay?.plan ||
      workoutDay.plan.intensity === "rest" ||
      (days.find((day) => day.day === today)?.workouts_completed ?? 0) > 0,
  });

  return (
    <>
      <Hero viewer={viewer} avatarUrl={avatarUrl} growth={garden.current} monthKey={garden.current.month} />
      <div className="grid gap-4 lg:grid-cols-12 lg:gap-5">
        {viewer.profile.welcomed_at === null ? (
          <div className="lg:col-span-12">
            <WelcomeCard name={viewer.profile.display_name} />
          </div>
        ) : null}
        {unread.length > 0 ? (
          <div className="lg:col-span-12">
            <NoteCard note={unread[0]} count={unread.length} />
          </div>
        ) : null}
        {nudge ? (
          <div className="lg:col-span-12">
            <NudgeCard key={nudge} kind={nudge} />
          </div>
        ) : null}
        <CalorieCard totals={diary.totals} targets={targets} className="lg:col-span-7" />
        <WaterCard
          total={water}
          goal={targets.water_ml}
          date={today}
          accessory={accessoryForBadges(earned)}
          look={pandaLookOf(viewer.profile)}
          className="lg:col-span-5"
        />
        <WorkoutCard day={workoutDay} active={active} className="lg:col-span-5" />
        <MealsCard entries={diary.entries} planned={planned} today={today} className="lg:col-span-7" />
        <HabitBed habits={habits} today={today} className="lg:col-span-7" />
        <WeekCard days={days} stats={stats} today={today} className="lg:col-span-5" />
      </div>
    </>
  );
}
