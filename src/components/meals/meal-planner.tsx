"use client";

import { useOptimistic, useState } from "react";
import {
  BookPlus,
  Check,
  ChevronLeft,
  Copy,
  CopyPlus,
  Heart,
  MoreHorizontal,
  Pencil,
  Plus,
  Replace,
  Search,
  ShoppingBasket,
  Trash2,
  WandSparkles,
} from "lucide-react";
import { MealArt } from "@/components/illustrations/meal-art";
import { FoodPicker } from "@/components/nutrition/food-picker";
import { MacroLine } from "@/components/nutrition/macro-fields";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useConfirm } from "@/components/ui/confirm";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/ui/menu";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import {
  copyMealWeek,
  deletePlannedMeal,
  fillMealWeek,
  logPlannedMeal,
  savePlannedMeal,
  setMealFavourite,
} from "@/lib/actions/nutrition";
import type { Food, PlannedMeal } from "@/lib/data/nutrition";
import { addDays, formatDate, type IsoDate } from "@/lib/dates";
import {
  MEAL_LABELS,
  MEAL_SLOTS,
  formatRinggit,
  grabFoodSearchUrl,
  shoppingList,
  sumMacros,
  summariseBudget,
  type MealSlot,
} from "@/lib/nutrition";
import { cn, plural, wholeNumber } from "@/lib/utils";
import { BudgetCard, BudgetNote } from "./budget-card";
import { MealForm } from "./meal-form";

type Panel =
  | { mode: "pick"; slot: MealSlot; replace: PlannedMeal | null }
  | { mode: "write"; slot: MealSlot; replace: PlannedMeal | null; name: string }
  | { mode: "edit"; slot: MealSlot; meal: PlannedMeal };

export function MealPlanner({
  dates,
  today,
  initialDay,
  meals: savedMeals,
  foods,
  limits,
}: {
  dates: IsoDate[];
  today: IsoDate;
  initialDay: IsoDate;
  meals: PlannedMeal[];
  foods: Food[];
  limits: { daily: number; weekly: number };
}) {
  const [day, setDay] = useState(initialDay);
  const [panel, setPanel] = useState<Panel>({ mode: "pick", slot: "breakfast", replace: null });
  const [open, setOpen] = useState(false);
  const { run, pending } = useAction();
  const [meals, setHeart] = useOptimistic(savedMeals, (current, [id, favourite]: [string, boolean]) =>
    current.map((meal) => (meal.id === id ? { ...meal, is_favourite: favourite } : meal)),
  );

  const budget = summariseBudget(meals, dates, limits);
  const dayBudget = budget.days.find((entry) => entry.date === day);
  const dayMeals = meals.filter((meal) => meal.planned_on === day);
  const dayMacros = sumMacros(dayMeals);

  const show = (next: Panel) => {
    setPanel(next);
    setOpen(true);
  };
  const favourite = (meal: PlannedMeal) =>
    run(() => {
      setHeart([meal.id, !meal.is_favourite]);
      return setMealFavourite(meal.id, !meal.is_favourite);
    });
  const pick = (food: Food, slot: MealSlot, replace: PlannedMeal | null) =>
    run(
      () =>
        savePlannedMeal(replace?.id ?? null, {
          name: food.name,
          serving_label: food.serving_label,
          calories: food.calories,
          protein_g: food.protein_g,
          carbs_g: food.carbs_g,
          fat_g: food.fat_g,
          price_rm: food.price_rm ?? 0,
          category: food.category,
          is_approximate: food.is_approximate,
          meal_type: slot,
          planned_on: day,
          note: "",
          saved_food_id: food.id,
        }),
      {
        success: replace ? "Swapped" : `Planned for ${formatDate(day, "weekday")}`,
        onSuccess: () => setOpen(false),
      },
    );

  const title =
    panel.mode === "edit"
      ? "Edit meal"
      : panel.replace
        ? `Instead of ${panel.replace.name}`
        : `Plan ${MEAL_LABELS[panel.slot].toLowerCase()}`;

  return (
    <>
      <ol
        className="mb-4 grid grid-cols-7 gap-1 rounded-2xl border border-border/70 bg-card p-1.5 shadow-card"
        aria-label="Days of the week"
      >
        {budget.days.map(({ date, spent, over }) => {
          const selected = date === day;
          return (
            <li key={date}>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => setDay(date)}
                className={cn(
                  "flex w-full flex-col items-center rounded-xl py-2 transition-colors duration-200 outline-none focus-visible:ring-4 focus-visible:ring-ring/35",
                  selected ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                )}
              >
                <span className="sr-only">
                  {formatDate(date, "full")}, {formatRinggit(spent)} planned
                </span>
                <span className={cn("text-xs", !selected && "text-muted-foreground")} aria-hidden>
                  {formatDate(date, "weekdayShort").slice(0, 2)}
                </span>
                <span
                  className={cn(
                    "numeral text-2xl leading-tight",
                    date === today && !selected && "text-rose-ink",
                  )}
                  aria-hidden
                >
                  {formatDate(date, "dayNumber")}
                </span>
                <span
                  className={cn(
                    "mt-1 size-1.5 rounded-full",
                    over > 0
                      ? "bg-peach-deep"
                      : spent > 0
                        ? selected
                          ? "bg-primary-foreground/80"
                          : "bg-rose"
                        : "bg-transparent",
                  )}
                  aria-hidden
                />
              </button>
            </li>
          );
        })}
      </ol>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-5">
        <div className="grid gap-4">
          <div className="flex items-end justify-between gap-3 px-1">
            <div>
              <h2 className="text-[1.75rem] leading-tight">{formatDate(day, "full")}</h2>
              <p className="text-[0.8125rem] text-muted-foreground">
                {dayMeals.length > 0 ? (
                  <MacroLine {...dayMacros} />
                ) : (
                  "A free day. Plan it or play it by ear."
                )}
              </p>
            </div>
            <p className="shrink-0 text-right">
              <span className="numeral block text-2xl leading-tight">
                {formatRinggit(dayBudget?.spent ?? 0)}
              </span>
              <span className="text-xs text-muted-foreground">of {formatRinggit(limits.daily)}</span>
            </p>
          </div>
          {dayBudget && dayBudget.over > 0 ? (
            <BudgetNote>
              {formatRinggit(dayBudget.over)} over your daily budget. Lovely now and then, or swap one meal to
              balance it.
            </BudgetNote>
          ) : null}

          {MEAL_SLOTS.map((slot) => {
            const inSlot = dayMeals.filter((meal) => meal.meal_type === slot);
            return (
              <section key={slot} aria-label={MEAL_LABELS[slot]}>
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <h3 className="font-sans text-sm font-semibold text-rose-ink">{MEAL_LABELS[slot]}</h3>
                  {inSlot.length > 0 ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Add another ${MEAL_LABELS[slot].toLowerCase()}`}
                      onClick={() => show({ mode: "pick", slot, replace: null })}
                    >
                      <Plus aria-hidden />
                    </Button>
                  ) : null}
                </div>
                <div className="grid gap-3">
                  {inSlot.map((meal) => (
                    <MealCard
                      key={meal.id}
                      meal={meal}
                      today={today}
                      eager={slot === "breakfast" || slot === "lunch"}
                      onFavourite={() => favourite(meal)}
                      onReplace={() => show({ mode: "pick", slot, replace: meal })}
                      onEdit={() => show({ mode: "edit", slot, meal })}
                    />
                  ))}
                  {inSlot.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => show({ mode: "pick", slot, replace: null })}
                      className="flex h-16 items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-input text-sm font-semibold text-muted-foreground transition-colors outline-none hover:bg-card focus-visible:ring-4 focus-visible:ring-ring/35"
                    >
                      <Plus className="size-4.5" aria-hidden /> Plan {MEAL_LABELS[slot].toLowerCase()}
                    </button>
                  ) : null}
                </div>
              </section>
            );
          })}
        </div>

        <div className="grid gap-4 lg:sticky lg:top-8">
          <BudgetCard budget={budget} weekly={limits.weekly} />
          <WeekGlance dates={dates} meals={meals} day={day} onSelect={setDay} />
          <ShoppingWeek meals={meals} />
          <WeekTools dates={dates} />
        </div>
      </div>

      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={panel.mode === "pick" ? formatDate(day, "full") : undefined}
      >
        {panel.mode === "pick" ? (
          <div className={cn(pending && "pointer-events-none opacity-60")}>
            <FoodPicker
              foods={foods}
              slot={panel.slot}
              showPrice
              onPick={(food) => pick(food, panel.slot, panel.replace)}
              onCreate={(name) => setPanel({ mode: "write", slot: panel.slot, replace: panel.replace, name })}
            />
          </div>
        ) : (
          <>
            {panel.mode === "write" ? (
              <Button
                variant="ghost"
                size="sm"
                className="-ml-3 mb-3"
                onClick={() => setPanel({ mode: "pick", slot: panel.slot, replace: panel.replace })}
              >
                <ChevronLeft aria-hidden /> Back to the list
              </Button>
            ) : null}
            <MealForm
              key={panel.mode === "edit" ? panel.meal.id : "new"}
              meal={panel.mode === "edit" ? panel.meal : null}
              replaceId={panel.mode === "write" ? panel.replace?.id : null}
              name={panel.mode === "write" ? panel.name : ""}
              slot={panel.slot}
              date={day}
              dates={dates}
              onDone={(date) => {
                setDay(date);
                setOpen(false);
              }}
            />
          </>
        )}
      </Sheet>
    </>
  );
}

function MealCard({
  meal,
  today,
  eager,
  onFavourite,
  onReplace,
  onEdit,
}: {
  meal: PlannedMeal;
  today: IsoDate;
  /** On screen as soon as the page opens. */
  eager: boolean;
  onFavourite: () => void;
  onReplace: () => void;
  onEdit: () => void;
}) {
  const { run, pending } = useAction();
  const confirm = useConfirm();
  // A meal planned for later goes into today's diary, because that is when she ate it.
  const logDate = meal.planned_on > today ? today : meal.planned_on;

  const remove = async () => {
    const sure = await confirm({
      title: `Remove ${meal.name}?`,
      description: "It leaves your plan. Anything already in your diary stays.",
      confirmLabel: "Remove",
      danger: true,
    });
    if (sure) run(() => deletePlannedMeal(meal.id), { success: "Removed from your plan" });
  };

  return (
    <Card className="p-3 sm:p-3">
      <div className="flex gap-4">
        <MealArt
          imageKey={meal.image_key}
          className="size-26 rounded-xl sm:size-28"
          sizes="112px"
          eager={eager}
        />
        <div className="min-w-0 flex-1 py-0.5">
          <div className="flex items-start justify-between gap-1">
            <p className="min-w-0 leading-snug font-semibold">{meal.name}</p>
            <Button
              variant="ghost"
              size="icon"
              className="relative -mt-2 -mr-1.5 -mb-4"
              aria-pressed={meal.is_favourite}
              aria-label={`Favourite ${meal.name}`}
              onClick={onFavourite}
            >
              <Heart className={cn("size-5 text-rose", meal.is_favourite && "fill-rose")} aria-hidden />
            </Button>
          </div>
          <p className="text-[0.8125rem] text-muted-foreground">
            {meal.category}, {formatRinggit(meal.price_rm)}
          </p>
          <p className="mt-1.5 text-[0.8125rem]">
            {meal.is_approximate ? "About " : ""}
            <MacroLine {...meal} />
          </p>
          {meal.note ? (
            <p className="mt-1 text-[0.8125rem] text-muted-foreground italic">{meal.note}</p>
          ) : null}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        {meal.logged ? (
          <span className="flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-sage-soft text-[0.8125rem] font-semibold text-sage-ink">
            <Check className="size-4" aria-hidden /> In your diary
          </span>
        ) : (
          <Button
            variant="soft"
            size="sm"
            className="h-10 flex-1 max-[359px]:px-2"
            pending={pending}
            onClick={() =>
              run(() => logPlannedMeal(meal.id, logDate), {
                success: logDate === today ? "Added to today's diary" : "Added to your diary",
              })
            }
          >
            <BookPlus aria-hidden /> Add to diary
          </Button>
        )}
        <Button variant="outline" size="sm" className="h-10 flex-1 max-[359px]:px-2" onClick={onReplace}>
          <Replace aria-hidden /> Replace
        </Button>
        <Menu>
          <MenuTrigger asChild>
            <Button variant="outline" size="icon-sm" className="size-10" aria-label={`More for ${meal.name}`}>
              <MoreHorizontal aria-hidden />
            </Button>
          </MenuTrigger>
          <MenuContent>
            <MenuItem onSelect={onEdit}>
              <Pencil aria-hidden /> Edit
            </MenuItem>
            <MenuItem asChild>
              <a href={grabFoodSearchUrl(meal.name)} target="_blank" rel="noopener noreferrer">
                <Search aria-hidden /> Search on GrabFood
              </a>
            </MenuItem>
            <MenuItem danger onSelect={remove}>
              <Trash2 aria-hidden /> Remove
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </Card>
  );
}

/** The whole week on one small card, like a page in a planner. */
function WeekGlance({
  dates,
  meals,
  day,
  onSelect,
}: {
  dates: IsoDate[];
  meals: PlannedMeal[];
  day: IsoDate;
  onSelect: (date: IsoDate) => void;
}) {
  return (
    <Card>
      <h2 className="mb-2 text-[1.45rem] leading-tight">The week at a glance</h2>
      <ul className="-mx-2">
        {dates.map((date) => {
          const planned = meals.filter((meal) => meal.planned_on === date);
          return (
            <li key={date}>
              <button
                type="button"
                onClick={() => onSelect(date)}
                aria-current={date === day ? "date" : undefined}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35",
                  date === day && "bg-muted",
                )}
              >
                <span className="w-9 text-[0.8125rem] font-semibold">{formatDate(date, "weekdayShort")}</span>
                <span className="flex min-w-0 flex-1 -space-x-2">
                  {planned.slice(0, 5).map((meal) => (
                    <MealArt
                      key={meal.id}
                      imageKey={meal.image_key}
                      className="size-10 rounded-full ring-2 ring-card"
                      sizes="40px"
                    />
                  ))}
                  {planned.length === 0 ? (
                    <span className="pl-2 text-[0.8125rem] text-muted-foreground">Free</span>
                  ) : null}
                </span>
                <span className="text-right text-xs text-muted-foreground tabular-nums">
                  {planned.length > 0 ? `${wholeNumber(sumMacros(planned).calories)} kcal` : ""}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function ShoppingWeek({ meals }: { meals: PlannedMeal[] }) {
  const [open, setOpen] = useState(false);
  const [ticked, setTicked] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);
  const items = shoppingList(meals);
  const total = items.reduce((sum, item) => sum + item.totalPrice, 0);

  const copy = async () => {
    const text = items
      .map(
        (item) =>
          `${item.count > 1 ? `${item.count} × ` : ""}${item.name}${item.servingLabel ? ` (${item.servingLabel})` : ""}`,
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <Button variant="outline" className="w-full" onClick={() => setOpen(true)}>
        <ShoppingBasket aria-hidden /> Shopping list
        {items.length > 0 ? (
          <span className="text-muted-foreground">· {plural(items.length, "thing")}</span>
        ) : null}
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Shopping list"
        description="Everything planned this week"
      >
        {items.length === 0 ? (
          <p className="text-muted-foreground">
            Nothing planned yet this week. Plan a few meals and your shopping list builds itself.
          </p>
        ) : (
          <div className="grid gap-4">
            <ul className="grid gap-1">
              {items.map((item) => {
                const done = ticked.has(item.name);
                return (
                  <li key={item.name}>
                    <button
                      type="button"
                      aria-pressed={done}
                      onClick={() =>
                        setTicked((current) => {
                          const next = new Set(current);
                          if (done) next.delete(item.name);
                          else next.add(item.name);
                          return next;
                        })
                      }
                      className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
                    >
                      <span
                        className={cn(
                          "grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors",
                          done ? "border-primary bg-primary text-primary-foreground" : "border-border",
                        )}
                      >
                        {done ? <Check className="size-4" aria-hidden /> : null}
                      </span>
                      <span className={cn("min-w-0 flex-1", done && "text-muted-foreground line-through")}>
                        <span className="block truncate font-medium">
                          {item.count > 1 ? `${item.count} × ` : ""}
                          {item.name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {item.servingLabel}
                          {item.servingLabel ? " · " : ""}
                          {item.slots.map((slot) => MEAL_LABELS[slot].toLowerCase()).join(", ")} ·{" "}
                          {item.days.map((day) => formatDate(day, "weekdayShort")).join(", ")}
                        </span>
                      </span>
                      {item.totalPrice > 0 ? (
                        <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                          {formatRinggit(item.totalPrice)}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {ticked.size} of {items.length} ticked
                {total > 0 ? <> · about {formatRinggit(total)} for the week</> : null}
              </p>
              <Button variant="soft" size="sm" onClick={() => void copy()}>
                {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
                {copied ? "Copied" : "Copy list"}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Tap a line to tick it off as it goes in the basket.
            </p>
          </div>
        )}
      </Sheet>
    </>
  );
}

function WeekTools({ dates }: { dates: IsoDate[] }) {
  const { run, pending } = useAction();
  const added = (count: number, nothing: string) => (count > 0 ? `${plural(count, "meal")} added` : nothing);
  return (
    <div className="grid gap-2">
      <Button
        variant="lavender"
        pending={pending}
        onClick={() =>
          run(() => fillMealWeek(dates[0]), {
            success: (count) => added(count, "Every place is already filled"),
          })
        }
      >
        <WandSparkles aria-hidden /> Fill the empty places
      </Button>
      <Button
        variant="ghost"
        disabled={pending}
        onClick={() =>
          run(() => copyMealWeek(addDays(dates[0], -7), dates[0]), {
            success: (count) => added(count, "Nothing new to copy from last week"),
          })
        }
      >
        <CopyPlus aria-hidden /> Copy last week
      </Button>
      <p className="px-3 text-center text-[0.8125rem] text-muted-foreground">
        GrabFood opens in its own app or tab. It shows what is open and what it costs today.
      </p>
    </div>
  );
}
