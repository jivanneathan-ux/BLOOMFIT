"use client";

import { useDeferredValue, useOptimistic, useState } from "react";
import { Heart, Plus, Search } from "lucide-react";
import { MealArt } from "@/components/illustrations/meal-art";
import { Pinky } from "@/components/illustrations/pinky";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Input } from "@/components/ui/field";
import { PillGroup } from "@/components/ui/segmented";
import { Sheet } from "@/components/ui/sheet";
import { useAction } from "@/hooks/use-action";
import { setFoodFavourite } from "@/lib/actions/nutrition";
import type { Food } from "@/lib/data/nutrition";
import { MEAL_LABELS, MEAL_SLOTS, formatRinggit, type MealSlot } from "@/lib/nutrition";
import { cn, wholeNumber } from "@/lib/utils";
import { FoodForm } from "./food-form";
import { matchesFood } from "./food-picker";

type Filter = "all" | "favourites" | MealSlot;

export function FoodsManager({ foods }: { foods: Food[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sheet, setSheet] = useState<{ food: Food | null } | null>(null);
  const [shown, setShown] = useState<Food | null>(null);
  const [round, setRound] = useState(0);
  const search = useDeferredValue(query.trim());
  const { run } = useAction();
  const [items, setHeart] = useOptimistic(foods, (current, [id, favourite]: [string, boolean]) =>
    current.map((food) => (food.id === id ? { ...food, is_favourite: favourite } : food)),
  );

  const open = (food: Food | null) => {
    setShown(food);
    setRound((count) => count + 1);
    setSheet({ food });
  };
  const visible = items.filter(
    (food) =>
      (filter === "all" || (filter === "favourites" ? food.is_favourite : food.meal_type === filter)) &&
      (!search || matchesFood(food, search)),
  );

  return (
    <>
      <div className="mb-3 flex gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Search your foods"
            placeholder="Search"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="rounded-full pl-11"
          />
        </div>
        <Button className="h-12" onClick={() => open(null)}>
          <Plus aria-hidden /> New
        </Button>
      </div>
      <PillGroup<Filter>
        label="Show"
        value={filter}
        onChange={setFilter}
        className="no-scrollbar -mx-4 mb-4 flex-nowrap overflow-x-auto px-4 *:shrink-0 sm:mx-0 sm:px-0"
        options={[
          { value: "all", label: "All" },
          { value: "favourites", label: "Favourites" },
          ...MEAL_SLOTS.map((value) => ({ value, label: MEAL_LABELS[value] })),
        ]}
      />
      {visible.length === 0 ? (
        <Card>
          <EmptyState
            art={
              foods.length === 0 ? (
                <Pinky variant="food" sizes="128px" className="h-44 aspect-[2/3] rounded-[2rem]" />
              ) : (
                <MealArt imageKey={null} className="size-24 rounded-full" />
              )
            }
            title={foods.length === 0 ? "Your foods live here" : "Nothing found"}
            action={
              <Button variant="soft" onClick={() => open(null)}>
                Add a food
              </Button>
            }
          >
            {foods.length === 0
              ? "Save the things you eat often and logging takes one tap."
              : "Try another word, or add it yourself."}
          </EmptyState>
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:gap-4">
          {visible.map((food) => (
            <li key={food.id}>
              <Card className="relative flex items-center gap-4 p-3 sm:p-3">
                <MealArt imageKey={food.image_key} className="size-20 rounded-xl" sizes="80px" />
                <div className="min-w-0 flex-1 pr-11">
                  <button
                    type="button"
                    onClick={() => open(food)}
                    className="line-clamp-2 max-w-full rounded-md text-left leading-snug font-semibold outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-4 focus-visible:after:ring-ring/35"
                  >
                    {food.name}
                  </button>
                  <p className="line-clamp-2 text-[0.8125rem] leading-snug text-muted-foreground">
                    {food.category}, {food.serving_label}
                  </p>
                  <p className="mt-1 text-[0.8125rem] leading-snug">
                    {food.is_approximate ? "About " : ""}
                    {wholeNumber(food.calories)}&nbsp;kcal, P&nbsp;{wholeNumber(food.protein_g)}
                    {food.price_rm !== null ? `, ${formatRinggit(food.price_rm)}` : ""}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-1/2 right-2 -translate-y-1/2"
                  aria-pressed={food.is_favourite}
                  aria-label={`Favourite ${food.name}`}
                  onClick={() =>
                    run(() => {
                      setHeart([food.id, !food.is_favourite]);
                      return setFoodFavourite(food.id, !food.is_favourite);
                    })
                  }
                >
                  <Heart className={cn("size-5 text-rose", food.is_favourite && "fill-rose")} aria-hidden />
                </Button>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Sheet
        open={sheet !== null}
        onOpenChange={(next) => (next ? null : setSheet(null))}
        title={shown ? "Edit food" : "New food"}
      >
        <FoodForm key={round} food={shown} name={shown ? "" : search} onDone={() => setSheet(null)} />
      </Sheet>
    </>
  );
}
