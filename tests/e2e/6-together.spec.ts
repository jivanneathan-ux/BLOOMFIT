import type { Page } from "@playwright/test";
import { confirmWith, expect, main, sessionFile, sheet, test, toast } from "./support";

test.use({ storageState: sessionFile("her") });
test.describe.configure({ mode: "serial" });

/** Both people at once: hers is the test's own page, his opens beside it. */
const withHim = async (page: Page, work: (his: Page) => Promise<void>) => {
  const context = await page
    .context()
    .browser()!
    .newContext({
      storageState: sessionFile("him"),
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
  await work(await context.newPage());
  await context.close();
};

test("he sends a note, she opens it, keeps it close and finds it again", async ({ page }) => {
  await withHim(page, async (his) => {
    await his.goto("/supporter");
    await his.getByRole("button", { name: "Send note" }).click();
    await expect(his.getByText("Write her a few words first")).toBeVisible();
    await his.getByRole("radio", { name: "Weekly love note" }).click();
    await his.getByLabel("Title").fill("Our week");
    // Text is only ever shown as text.
    await his.getByLabel("Your words").fill("So proud of you.\n<img src=x onerror=alert(1)> ❤️");
    await his.getByRole("button", { name: "Send note" }).click();
    await toast(his, "Sent with love");
    await expect(his.getByText("So proud of you.")).toBeVisible();
    await expect(his.getByText(/^Opened/)).toBeHidden();
  });

  await page.goto("/home");
  await main(page)
    .getByRole("link", { name: /A little note for you/ })
    .click();
  await expect(sheet(page).getByText("So proud of you.")).toBeVisible();
  await expect(sheet(page).getByText("<img src=x onerror=alert(1)>")).toBeVisible();
  await expect(sheet(page).getByText(/From Sam/)).toBeVisible();
  await sheet(page).getByRole("button", { name: "Keep close" }).click();
  await expect(sheet(page).getByRole("button", { name: "Kept close" })).toBeVisible();
  await page.waitForTimeout(800);
  await page.reload();
  await main(page).getByRole("radio", { name: "Favourites" }).click();
  await expect(main(page).getByText("Our week")).toBeVisible();
  await page.goto("/home");
  await expect(main(page).getByRole("link", { name: /A little note for you/ })).toBeHidden();
});

test("he sees nothing until she shares it, and nothing again once she stops", async ({ page }) => {
  await withHim(page, async (his) => {
    await his.goto("/supporter");
    await expect(his.getByText("Nothing is shared right now")).toBeVisible();

    await page.goto("/settings");
    for (const name of ["Workout count", "Flower and badges", "When you read a note"])
      await main(page).getByRole("switch", { name }).click();
    await page.waitForTimeout(1200);
    await his.reload();
    await expect(his.getByText("Workouts this week")).toBeVisible();
    await expect(his.getByText("Her flower this month")).toBeVisible();
    await expect(his.getByText(/^Opened/)).toBeVisible();
    // The rest stays hidden.
    for (const text of ["Latest weight", "Average calories", "Habits this week", "Water goal reached"])
      await expect(his.getByText(text)).toBeHidden();

    await main(page).getByRole("switch", { name: "Workout count" }).click();
    await page.waitForTimeout(800);
    await his.reload();
    await expect(his.getByText("Her flower this month")).toBeVisible();
    await expect(his.getByText("Workouts this week")).toBeHidden();
  });
});

test("he can take a note back", async ({ page }) => {
  await withHim(page, async (his) => {
    await his.goto("/supporter");
    await his.getByRole("button", { name: "Give me an idea" }).click();
    await his.getByRole("button", { name: "Send note" }).click();
    await toast(his, "Sent with love");
    await page.goto("/notes");
    await expect(main(page).getByText("Tap to open")).toBeVisible();
    await his.getByRole("button", { name: "Take this note back" }).first().click();
    await confirmWith(his, "Take it back");
    await toast(his, "Taken back");
    await page.reload();
    await expect(main(page).getByText("Tap to open")).toBeHidden();
  });
});

test("disconnecting ends all sharing, and a new invitation starts with everything off", async ({ page }) => {
  await page.goto("/settings");
  const settings = main(page);
  await settings.getByRole("button", { name: "Disconnect from Sam" }).click();
  await confirmWith(page, "Disconnect");
  await settings.getByRole("button", { name: "Create an invitation" }).click();
  const code = (await settings.locator(".select-all").innerText()).trim();

  await withHim(page, async (his) => {
    await his.goto("/supporter");
    await expect(his.getByRole("heading", { name: "Not connected yet" })).toBeVisible();
    await expect(his.getByText("Her flower this month")).toBeHidden();
    await his.getByLabel("Invitation code").fill("wrong-code-123");
    await his.getByRole("button", { name: "Connect", exact: true }).click();
    await expect(his.getByRole("alert").filter({ hasText: "isn't valid" })).toBeVisible();
    await his.getByLabel("Invitation code").fill(code);
    await his.getByRole("button", { name: "Connect", exact: true }).click();
    await expect(his.getByText("Nothing is shared right now")).toBeVisible();
  });
  await page.reload();
  await expect(settings.getByRole("switch", { name: "Flower and badges" })).not.toBeChecked();
});

test("profile, targets, budget, reminders and night mode are saved", async ({ page }) => {
  await page.goto("/profile/edit");
  await main(page).getByLabel("Main goal").fill("Feel strong");
  await main(page).getByLabel("Age").fill("7");
  await main(page).getByRole("button", { name: "Save changes" }).click();
  await expect(main(page).getByText("This should be between 13 and 120")).toBeVisible();
  await main(page).getByLabel("Age").fill("29");
  await main(page).getByRole("button", { name: "Add one" }).click();
  await main(page).getByLabel("Objective 2", { exact: true }).fill("Sleep well");
  await main(page).getByRole("button", { name: "Save changes" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(main(page).getByText("Feel strong")).toBeVisible();
  await expect(main(page).getByText("Sleep well")).toBeVisible();

  await main(page).getByRole("button", { name: "Edit daily targets" }).click();
  await sheet(page).getByLabel("Calories").fill("900");
  await sheet(page).getByRole("button", { name: "Save targets" }).click();
  await expect(sheet(page).getByText("Please choose between 1,200 and 5,000 kcal")).toBeVisible();
  await sheet(page).getByLabel("Calories").fill("1700");
  await sheet(page).getByRole("button", { name: "Save targets" }).click();
  await expect(main(page).getByText("1,700")).toBeVisible();

  await page.goto("/settings");
  const settings = main(page);
  await settings.getByLabel("Lunch", { exact: true }).last().fill("25");
  await settings.getByRole("button", { name: "Use RM72 a day and RM504 a week" }).click();
  await settings.getByRole("button", { name: "Save budget" }).click();
  await toast(page, "Budget saved");
  await settings.getByRole("button", { name: /^Gym .*Change the times/ }).click();
  await sheet(page).getByLabel("Time 1").fill("07:15");
  await sheet(page).getByRole("button", { name: "Save and switch on" }).click();
  await expect(settings.getByRole("switch", { name: "Gym" })).toBeChecked();
  await expect(settings.getByText(/7:15 am/)).toBeVisible();

  await settings.getByRole("radio", { name: "Lavender" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
  await page.waitForTimeout(800);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "night");
  await expect(settings.getByText(/7:15 am/)).toBeVisible();
  await settings.getByRole("radio", { name: "Light" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-theme", "night");
  await page.waitForTimeout(800);
});
