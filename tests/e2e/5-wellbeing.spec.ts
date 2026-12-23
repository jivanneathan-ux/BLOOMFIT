import { closeCelebrations, confirmWith, expect, main, sessionFile, sheet, test, toast } from "./support";

test.use({ storageState: sessionFile("her") });
test.describe.configure({ mode: "serial" });

test("water: one tap, a custom amount, a new goal, undo and history", async ({ page }) => {
  await page.goto("/home");
  await main(page).getByRole("button", { name: "+250 ml of water" }).click();
  await expect(main(page).getByText("250").first()).toBeVisible();
  await page.waitForTimeout(800);
  await page.goto("/water");
  const water = main(page);
  await expect(water.getByText("of 2,000 ml")).toBeVisible();
  await water.getByRole("button", { name: "+500 ml of water" }).click();
  await water.getByRole("button", { name: "Add another amount" }).click();
  await sheet(page).getByLabel("Another amount").fill("0");
  await sheet(page).getByRole("button", { name: "Add water" }).click();
  await expect(sheet(page).getByRole("alert")).toHaveText("Please choose between 1 and 5,000 ml");
  await sheet(page).getByLabel("Another amount").fill("330");
  await sheet(page).getByRole("button", { name: "Add water" }).click();
  await expect(water.getByText("1,080").first()).toBeVisible();
  await closeCelebrations(page);
  await page.reload();
  await expect(water.getByText("1,080").first()).toBeVisible();

  await water.getByRole("button", { name: "Remove 330 millilitres" }).click();
  await expect(water.getByText("750", { exact: true })).toBeVisible();
  await toast(page, "Removed");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(water.getByText("1,080").first()).toBeVisible();

  await water.getByRole("button", { name: "Change my goal" }).click();
  await sheet(page).getByLabel("Goal for a day").fill("1000");
  await sheet(page).getByRole("button", { name: "Save goal" }).click();
  await toast(page, "Goal saved");
  await expect(water.getByText("You reached your goal. Fresh as dew!")).toBeVisible();
  await water.getByRole("link", { name: "Previous day" }).click();
  await expect(water.getByText("Nothing noted for this day.")).toBeVisible();
});

test("habits: tick, add, pause, resume and delete", async ({ page }) => {
  await page.goto("/habits");
  const habits = main(page);
  const todayFlower = (name: string) =>
    habits.getByRole("button", { name: new RegExp(`^${name}, `), disabled: false }).last();
  await todayFlower("Slept 7–9 hours").click();
  await expect(todayFlower("Slept 7–9 hours")).toHaveAttribute("aria-pressed", "true");
  await page.waitForTimeout(800);
  await closeCelebrations(page);
  await page.reload();
  await expect(todayFlower("Slept 7–9 hours")).toHaveAttribute("aria-pressed", "true");

  await habits.getByRole("button", { name: "Add a habit" }).click();
  await sheet(page).getByRole("button", { name: "Plant this habit" }).click();
  await expect(sheet(page).getByText("What would you like to do?")).toBeVisible();
  await sheet(page).getByLabel("Habit", { exact: true }).fill("Call grandma");
  await sheet(page).getByRole("radio", { name: "Heart" }).click();
  await sheet(page).getByRole("button", { name: "Plant this habit" }).click();
  await expect(habits.getByRole("heading", { name: "Call grandma" })).toBeVisible();

  const options = async (item: string) => {
    await habits.getByRole("button", { name: "Options for Call grandma" }).click();
    await page.getByRole("menuitem", { name: item }).click();
  };
  await options("Pause");
  await expect(habits.getByRole("heading", { name: "Resting" })).toBeVisible();
  await habits.getByRole("button", { name: "Resume" }).click();
  await expect(habits.getByRole("heading", { name: "Call grandma" })).toBeVisible();
  await options("Delete");
  await confirmWith(page, "Delete");
  await expect(habits.getByRole("heading", { name: "Call grandma" })).toBeHidden();
});

test("the garden grew and kept the badges", async ({ page }) => {
  await page.goto("/garden");
  const garden = main(page);
  await expect(garden.getByRole("heading", { name: "Small sprout" }).first()).toBeVisible();
  await expect(garden.getByText("The first one")).toBeVisible();
  await expect(garden.getByText("First petal")).toBeVisible();
  // Badges that are earned only once are stored under a placeholder date. She sees the real one.
  await expect(garden.getByText(/\b2000\b/)).toHaveCount(0);
});
