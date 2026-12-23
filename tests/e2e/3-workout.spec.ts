import { closeCelebrations, confirmWith, expect, main, sessionFile, sheet, test, toast } from "./support";

test.use({ storageState: sessionFile("her") });
test.describe.configure({ mode: "serial" });

test("the programme can be edited", async ({ page }) => {
  await page.goto("/workouts/plan");
  const plan = main(page);
  await plan.getByRole("button", { name: "Tuesday" }).click();
  await plan.getByRole("button", { name: "Edit this day" }).click();
  await sheet(page).getByLabel("Name").fill("Back and a little core");
  await sheet(page).getByRole("button", { name: "Save changes" }).click();
  await toast(page, "Changes saved");
  await expect(plan.getByRole("heading", { name: "Back and a little core" })).toBeVisible();

  // An exercise of her own.
  await plan.getByRole("button", { name: "Add an exercise" }).click();
  await sheet(page).getByLabel("Search exercises").fill("Ballet plié");
  await sheet(page).getByRole("button", { name: "Write my own" }).click();
  await expect(sheet(page).getByLabel("Exercise", { exact: true })).toHaveValue("Ballet plié");
  await sheet(page).getByLabel("Sets").fill("2");
  await sheet(page).getByLabel("Reps from").fill("15");
  await sheet(page).getByLabel("to", { exact: true }).fill("20");
  await sheet(page)
    .getByRole("button", { name: /Add|Save/ })
    .last()
    .click();
  await expect(plan.getByText("Ballet plié")).toBeVisible();

  // Up one place, still there after a reload, and out again.
  const names = plan.getByRole("listitem");
  const last = (await names.count()) - 1;
  await plan.getByRole("button", { name: "Options for Ballet plié" }).click();
  await page.getByRole("menuitem", { name: "Move up" }).click();
  await expect(names.nth(last - 1)).toContainText("Ballet plié");
  await page.waitForTimeout(800);
  await page.reload();
  await plan.getByRole("button", { name: "Tuesday" }).click();
  await expect(names.nth(last - 1)).toContainText("Ballet plié");
  await plan.getByRole("button", { name: "Options for Ballet plié" }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await sheet(page).getByRole("button", { name: "Remove exercise" }).click();
  await confirmWith(page, "Remove");
  await expect(plan.getByText("Ballet plié")).toBeHidden();
});

test("a whole workout: weights, rest, a reload in between, and the celebration", async ({ page }) => {
  await page.goto("/workouts");
  await main(page).getByRole("button", { name: /^Tue/ }).click();
  await main(page)
    .getByRole("button", { name: /Start|Do this one today/ })
    .click();
  await sheet(page)
    .getByRole("button", { name: /I feel good/ })
    .click();
  await expect(page).toHaveURL(/\/workouts\/session\//);

  const first = page.locator("#sets-0");
  await first.getByLabel("Set 1, kilograms").fill("27,5");
  await first.getByLabel("Set 1, reps").fill("12");
  await first.getByRole("button", { name: "Set 1 done" }).click();
  await expect(page.getByRole("timer", { name: /^Rest/ })).toBeVisible();
  await page.getByRole("button", { name: "15 seconds more" }).click();
  await page.getByRole("button", { name: "2", exact: true }).click();
  await page.getByRole("button", { name: "Skip the rest" }).click();
  // The weight carries over to the next set, the way she typed it.
  await expect(first.getByLabel("Set 2, kilograms")).toHaveValue("27,5");
  await first.getByRole("button", { name: "Set 2 done" }).click();
  await expect(first.getByRole("button", { name: "Set 2 done" })).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(800);

  await page.reload();
  await expect(first.getByLabel("Set 1, kilograms")).toHaveValue("27.5");
  await expect(first.getByRole("button", { name: "Set 2 done" })).toHaveAttribute("aria-pressed", "true");
  // The dashboard offers to continue.
  await page.goto("/home");
  await main(page)
    .getByRole("link", { name: /Continue/ })
    .click();

  await page.getByRole("button", { name: /Finish workout/ }).click();
  await sheet(page).getByRole("radio", { name: "Strong" }).click();
  await sheet(page)
    .getByLabel(/A note for next time/)
    .fill("Seat on 4");
  await sheet(page).getByRole("button", { name: "Finish workout" }).click();
  await expect(
    page
      .getByRole("dialog")
      .or(page.getByRole("heading", { name: /You did it, Rosie!/ }))
      .first(),
  ).toBeVisible();
  await closeCelebrations(page);
  await expect(page.getByRole("heading", { name: "You did it, Rosie!" })).toBeVisible();
  await expect(page.getByText("27.5 kg × 12, 27.5 kg × 12")).toBeVisible();
  await page.reload();
  await expect(page.getByText("27.5 kg × 12, 27.5 kg × 12")).toBeVisible();
  await expect(page.getByLabel("Your note about this workout")).toHaveValue("Seat on 4");
});

test("history, personal bests and the next target remember it", async ({ page }) => {
  await page.goto("/workouts/history");
  await expect(main(page).getByText("Back and a little core").first()).toBeVisible();
  await page.goto("/workouts/exercises/lat-pulldown");
  await expect(main(page).getByText(/27\.5/).first()).toBeVisible();
  await page.goto("/workouts");
  await expect(
    main(page)
      .getByText(/Lat pulldown/)
      .first(),
  ).toBeVisible();
  await page.goto("/home");
  await expect(main(page).getByText("Done for today")).toBeVisible();
  await expect(main(page).getByText(/1 workout so far/)).toBeVisible();
});

test("a session can be left without saving", async ({ page }) => {
  await page.goto("/workouts");
  await main(page).getByRole("button", { name: /^Thu/ }).click();
  await main(page)
    .getByRole("button", { name: /Start|Do this one today/ })
    .click();
  await sheet(page)
    .getByRole("button", { name: /Still sore/ })
    .click();
  await expect(page).toHaveURL(/\/workouts\/session\//);
  const first = page.locator("#sets-0");
  for (const box of await first.getByLabel(/^Set 1, /).all())
    if ((await box.inputValue()) === "") await box.fill("10");
  await first.getByRole("button", { name: "Set 1 done" }).click();
  await expect(first.getByRole("button", { name: "Set 1 done" })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Workout options" }).click();
  await page.getByRole("menuitem", { name: "Discard workout" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("The set you ticked will be removed");
  await confirmWith(page, "Discard");
  await expect(page).toHaveURL(/\/workouts$/);
  await expect(main(page).getByRole("link", { name: /Continue/ })).toBeHidden();
});
