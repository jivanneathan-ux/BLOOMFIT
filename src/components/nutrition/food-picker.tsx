"use client";

import { useDeferredValue, useMemo, useState, type ReactNode } from "react";
import { Heart, Plus, Search } from "lucide-react";
import { MealArt } from "@/components/illustrations/meal-art";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import type { Food } from "@/lib/data/nutrition";
import { MEAL_LABELS, formatRinggit, type MealSlot } from "@/lib/nutrition";
import { wholeNumber } from "@/lib/utils";

const normalise = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase();

export const matchesFood = (food: Pick<Food, "name" | "category">, query: string) => {
  const text = normalise(`${food.name} ${food.category}`);
  return normalise(query)
    .split(/\s+/)
    .every((word) => text.includes(word));
};

export function FoodRow({
  food,
  onPick,
  showPrice,
}: {
  food: Food;
  onPick: () => void;
  showPrice?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onPick}
      className="flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-4 focus-visible:ring-ring/35"
    >
      <MealArt imageKey={food.image_key} className="size-14" sizes="56px" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5 font-semibold">
          <span className="line-clamp-2 leading-snug">{food.name}</span>
          {food.is_favourite ? (
            <Heart className="size-3.5 shrink-0 fill-rose text-rose" aria-label="Favourite" />
          ) : null}
        </span>
        <span className="block text-[0.8125rem] leading-snug text-muted-foreground">
          {food.is_approximate ? "About " : ""}
          {wholeNumber(food.calories)}&nbsp;kcal, P&nbsp;{wholeNumber(food.protein_g)}
          {showPrice && food.price_rm !== null ? `, ${formatRinggit(food.price_rm)}` : ""}
        </span>
      </span>
      <Plus className="size-5 shrink-0 text-rose-ink" aria-hidden />
    </button>
  );
}

/** Finds something she already saved, with the most likely choices first. */
export function FoodPicker({
  foods,
  recentIds = [],
  slot,
  onPick,
  onCreate,
  showPrice,
  children,
}: {
  foods: Food[];
  recentIds?: string[];
  slot: MealSlot;
  onPick: (food: Food) => void;
  onCreate: (name: string) => void;
  showPrice?: boolean;
  children?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const search = useDeferredValue(query.trim());

  const sections = useMemo(() => {
    if (search) return [{ title: "Results", foods: foods.filter((food) => matchesFood(food, search)) }];
    const recent = recentIds
      .map((id) => foods.find((food) => food.id === id))
      .filter((food): food is Food => food !== undefined);
    const shown = new Set(recent.slice(0, 4).map((food) => food.id));
    const rest = foods.filter((food) => !shown.has(food.id));
    const forSlot = rest.filter((food) => food.meal_type === slot);
    return [
      { title: "Lately", foods: recent.slice(0, 4) },
      { title: `For ${MEAL_LABELS[slot].toLowerCase()}`, foods: forSlot },
      { title: "Everything else", foods: rest.filter((food) => food.meal_type !== slot) },
    ];
  }, [foods, recentIds, search, slot]);
  const empty = sections.every((section) => section.foods.length === 0);

  return (
    <div>
      <div className="sticky top-0 z-10 -mx-1 bg-popover px-1 pb-3">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-4 size-4.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            aria-label="Search your foods"
            placeholder="Search your foods"
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="rounded-full pl-11"
          />
        </div>
      </div>
      <Button variant="soft" className="mb-4 w-full" onClick={() => onCreate(search)}>
        <Plus aria-hidden />{" "}
        {search ? `Add "${search.length > 24 ? `${search.slice(0, 24)}…` : search}" myself` : "Something new"}
      </Button>
      {search ? null : children}
      {sections.map((section) =>
        section.foods.length > 0 ? (
          <section key={section.title} className="mb-4">
            <h3 className="mb-1 font-sans text-[0.8125rem] font-semibold text-muted-foreground">
              {section.title}
            </h3>
            <ul>
              {section.foods.map((food) => (
                <li key={food.id}>
                  <FoodRow food={food} onPick={() => onPick(food)} showPrice={showPrice} />
                </li>
              ))}
            </ul>
          </section>
        ) : null,
      )}
      {empty ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          {search ? "Nothing saved with that name yet." : "Your saved foods will appear here."}
        </p>
      ) : null}
    </div>
  );
}
