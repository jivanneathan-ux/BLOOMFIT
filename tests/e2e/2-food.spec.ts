import {
  closeCelebrations,
  confirmWith,
  daysAgo,
  expect,
  main,
  sessionFile,
  sheet,
  test,
  toast,
} from "./support";

test.use({ storageState: sessionFile("her") });
test.describe.configure({ mode: "serial" });

test("adding, correcting and removing food updates the day", async ({ page }) => {
  await page.goto("/nutrition");
  const calories = page.getByRole("progressbar", { name: "Calories" });
  const protein = page.getByRole("progressbar", { name: "Protein" });
  await expect(calories).toHaveAttribute("aria-valuenow", "0");

  // Something new, with a comma as decimal sign, two servings and her own numbers.
  await page.getByRole("button", { name: "Add to breakfast" }).click();
  await sheet(page).getByRole("button", { name: "Something new" }).click();
  await sheet(page).getByRole("button", { name: "Add to breakfast" }).click();
  await expect(sheet(page).getByText("What did you have?").last()).toBeVisible();
  await sheet(page).getByLabel("What did you have?").fill("Kaya toast");
  await sheet(page).getByLabel("Calories").fill("210,5");
  await sheet(page).getByLabel("Protein").fill("6");
  await sheet(page).getByLabel("Carbs").fill("30");
  await sheet(page).getByLabel("Fat", { exact: true }).fill("7");
  await sheet(page).getByRole("button", { name: "Add to breakfast" }).click();
  await toast(page, "Added to breakfast");
  await closeCelebrations(page);
  await expect(calories).toHaveAttribute("aria-valuenow", /^21[01]$/);
  await expect(protein).toHaveAttribute("aria-valuenow", "6");
  await expect(
    main(page).getByText("1,439 kcal remaining").or(main(page).getByText("1,440 kcal remaining")),
  ).toBeVisible();

  // A saved food, found by searching.
  await page.getByRole("button", { name: "Add to lunch" }).click();
  await sheet(page).getByLabel("Search your foods").fill("tandoori");
  await sheet(page)
    .getByRole("button", { name: /tandoori/i })
    .last()
    .click();
  await sheet(page).getByRole("button", { name: "Add to lunch" }).click();
  await toast(page, "Added to lunch");
  await closeCelebrations(page);
  const afterLunch = Number(await calories.getAttribute("aria-valuenow"));
  expect(afterLunch).toBeGreaterThan(400);

  // Two servings of the toast.
  await main(page)
    .getByRole("button", { name: /Kaya toast/ })
    .click();
  await sheet(page)
    .getByRole("button", { name: /more|increase/i })
    .click();
  await sheet(page).getByRole("button", { name: "Save changes" }).click();
  await toast(page, "Changes saved");
  await expect
    .poll(async () => Number(await calories.getAttribute("aria-valuenow")))
    .toBeGreaterThan(afterLunch + 80);

  // It is still there after a reload, and on the dashboard.
  const total = await calories.getAttribute("aria-valuenow");
  await page.reload();
  await expect(calories).toHaveAttribute("aria-valuenow", total!);
  await page.goto("/home");
  await expect(page.getByRole("progressbar", { name: "Calories" })).toHaveAttribute("aria-valuenow", total!);

  await page.goto("/nutrition");
  await main(page)
    .getByRole("button", { name: /Kaya toast/ })
    .click();
  await sheet(page).getByRole("button", { name: "Remove entry" }).click();
  await confirmWith(page, "Remove");
  await expect(main(page).getByRole("button", { name: /Kaya toast/ })).toBeHidden();
  await expect
    .poll(async () => Number(await calories.getAttribute("aria-valuenow")))
    .toBeLessThan(Number(total));
});

test("impossible numbers are explained, not saved", async ({ page }) => {
  await page.goto("/nutrition");
  await page.getByRole("button", { name: "Add to snacks" }).click();
  await sheet(page).getByRole("button", { name: "Something new" }).click();
  await sheet(page).getByLabel("What did you have?").fill("Cake");
  await sheet(page).getByLabel("Calories").fill("99999");
  await sheet(page).getByRole("button", { name: "Add to snacks" }).click();
  await expect(sheet(page).getByText("This should be between 0 and 5000")).toBeVisible();
  await sheet(page).getByLabel("Calories").fill("a slice");
  await sheet(page).getByRole("button", { name: "Add to snacks" }).click();
  await expect(sheet(page).getByText("Please enter a number")).toBeVisible();
});

test("yesterday can be filled in later", async ({ page }) => {
  await page.goto("/nutrition");
  await main(page).getByRole("link", { name: "Previous day" }).click();
  await expect(page).toHaveURL(new RegExp(`date=${daysAgo(1)}`));
  await main(page).getByRole("button", { name: "Add to dinner" }).click();
  await sheet(page).getByLabel("Search your foods").fill("salmon");
  await sheet(page).getByRole("button", { name: /kcal/ }).first().click();
  await sheet(page).getByRole("button", { name: "Add to dinner" }).click();
  await toast(page, "Added to dinner");
  await closeCelebrations(page);
  await expect(main(page).getByText("Every day looks a little different")).toBeVisible();
});

test("saved foods can be added, favourited, edited and deleted", async ({ page }) => {
  await page.goto("/nutrition/foods");
  await main(page)
    .getByRole("button", { name: /Add|New/ })
    .first()
    .click();
  await sheet(page).getByLabel("Name").fill("Nasi lemak");
  await sheet(page).getByLabel("Category").fill("Rice");
  await sheet(page).getByLabel("Calories").fill("620");
  await sheet(page).getByLabel("Price").fill("9.50");
  await sheet(page).getByRole("button", { name: "Save food" }).click();
  await toast(page, "Saved to your foods");
  await main(page).getByRole("searchbox").fill("lemak");
  await main(page)
    .getByRole("button", { name: /Favourite Nasi lemak/ })
    .click();
  await expect(main(page).getByRole("button", { name: /Favourite Nasi lemak/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await main(page)
    .getByRole("button", { name: /Nasi lemak/ })
    .first()
    .click();
  await sheet(page).getByLabel("Calories").fill("640");
  await sheet(page).getByRole("button", { name: "Save changes" }).click();
  await expect(main(page).getByText(/640\s+kcal/)).toBeVisible();
  await main(page)
    .getByRole("button", { name: /Nasi lemak/ })
    .first()
    .click();
  await sheet(page).getByRole("button", { name: "Delete food" }).click();
  await confirmWith(page, "Delete");
  await expect(main(page).getByText("Nasi lemak")).toBeHidden();
});

// It stays in the diary, so 7-screens can check that it fits everywhere.
test("a very long name is welcome too", async ({ page }) => {
  const name = "Slow-cooked chicken and pumpkin porridge with extra ginger and spring onion";
  await page.goto("/nutrition");
  await page.getByRole("button", { name: "Add to dinner" }).click();
  await sheet(page).getByRole("button", { name: "Something new" }).click();
  await sheet(page).getByLabel("What did you have?").fill(name);
  await sheet(page).getByLabel("Calories").fill("430");
  await sheet(page).getByRole("button", { name: "Add to dinner" }).click();
  await toast(page, "Added to dinner");
  await closeCelebrations(page);
  await expect(main(page).getByRole("button", { name: new RegExp(name) })).toBeVisible();
});

test("the meal plan can be changed, stays in budget and reaches the diary", async ({ page }) => {
  await page.goto("/meals");
  const plan = main(page);
  await expect(plan.getByRole("heading", { name: "This week's spending" })).toBeVisible();

  // Replace breakfast with a meal she writes herself, priced over the day's budget.
  const breakfast = plan.getByRole("region", { name: "Breakfast" });
  await breakfast.getByRole("button", { name: "Replace" }).first().click();
  await sheet(page).getByRole("button", { name: "Something new" }).click();
  await sheet(page).getByLabel("Meal").fill("Birthday brunch");
  await sheet(page).getByLabel("Price").fill("120");
  await sheet(page).getByLabel("Calories").fill("700");
  await sheet(page).getByRole("button", { name: "Add to plan" }).click();
  await toast(page, /Planned for/);
  await expect(breakfast.getByText("Birthday brunch")).toBeVisible();
  await expect(plan.getByText(/over .*(budget|day)/i).first()).toBeVisible();

  // The search opens GrabFood outside the app.
  await breakfast.getByRole("button", { name: "More for Birthday brunch" }).click();
  await expect(page.getByRole("menuitem", { name: "Search on GrabFood" })).toHaveAttribute(
    "href",
    /^https:\/\/food\.grab\.com\/my\/en\/restaurants\?search=/,
  );
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await sheet(page).getByLabel("Price").fill("15");
  await sheet(page).getByRole("button", { name: "Save changes" }).click();
  await toast(page, "Changes saved");
  await expect(breakfast.getByText(/RM15/)).toBeVisible();

  await breakfast.getByRole("button", { name: "Favourite Birthday brunch" }).click();
  await expect(breakfast.getByRole("button", { name: "Favourite Birthday brunch" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await breakfast.getByRole("button", { name: "Add to diary" }).click();
  await toast(page, /Added to/);
  await closeCelebrations(page);
  await expect(breakfast.getByText("In your diary")).toBeVisible();

  await page.reload();
  await expect(breakfast.getByText("Birthday brunch")).toBeVisible();
  await expect(breakfast.getByText("In your diary")).toBeVisible();

  // A meal she already ate stays in the diary when the plan changes. The new one is not eaten yet.
  await breakfast.getByRole("button", { name: "Replace" }).click();
  await sheet(page)
    .getByRole("button", { name: /Greek yogurt and oats/ })
    .click();
  await toast(page, "Swapped");
  await expect(breakfast.getByText("Greek yogurt and oats")).toBeVisible();
  await expect(breakfast.getByText("In your diary")).toBeHidden();
  await expect(breakfast.getByRole("button", { name: "Add to diary" })).toBeVisible();
  await page.goto("/nutrition");
  await expect(main(page).getByText("Birthday brunch")).toBeVisible();

  await page.goto("/meals");
  await breakfast.getByRole("button", { name: "More for Greek yogurt and oats" }).click();
  await page.getByRole("menuitem", { name: "Remove" }).click();
  await confirmWith(page, "Remove");
  await expect(breakfast.getByText("Greek yogurt and oats")).toBeHidden();
  await plan.getByRole("button", { name: "Fill the empty places" }).click();
  await toast(page, /1 meal added/);
});
