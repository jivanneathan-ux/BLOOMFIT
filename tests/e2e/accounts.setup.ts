import { PASSWORD, createAccounts, expect, main, readAccounts, sessionFile, test } from "./support";

test.describe.configure({ mode: "serial" });

test("a stranger cannot open the app or create an account", async ({ page }) => {
  await page.goto("/home");
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/progress/photos");
  await expect(page).toHaveURL(/\/login\?next=%2Fprogress%2Fphotos$/);

  await page.goto("/register");
  await page.getByLabel("Invitation code").fill("not-a-real-code");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "isn't valid" })).toBeVisible();
});

test("she registers with her invitation and finds everything prepared", async ({ page }) => {
  const accounts = await createAccounts();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Bloom into your strongest self." })).toBeVisible();
  await page.getByRole("link", { name: "I have an invitation" }).click();
  await page.getByLabel("Invitation code").fill(accounts.primaryCode);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "Hello, beautiful" })).toBeVisible();

  // Mistakes are explained next to the field.
  await page.getByLabel("Email").fill(accounts.her);
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.getByText("Please use at least 8 characters")).toBeVisible();

  await page.getByLabel("Email").fill(accounts.her);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page).toHaveURL(/\/home$/);
  await expect(main(page).getByRole("heading", { level: 1 })).toContainText("beautiful!");
  await expect(page.getByRole("heading", { name: "Welcome to your garden, Rosie 🌷" })).toBeVisible();
  await page.getByRole("button", { name: "Let's begin" }).click();
  await expect(page.getByRole("heading", { name: /Welcome to your garden/ })).toBeHidden();
  await page.context().storageState({ path: sessionFile("her") });
});

test("he registers with the linked invitation and lands in his own space", async ({ page }) => {
  const accounts = readAccounts();
  await page.goto(`/register?code=${encodeURIComponent(accounts.supporterCode)}`);
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Your name").fill("Sam");
  await page.getByLabel("Email").fill(accounts.him);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page).toHaveURL(/\/supporter$/);
  await expect(page.getByRole("heading", { name: "Write to Rosie 🌷" })).toBeVisible();
  await page.context().storageState({ path: sessionFile("him") });
});

test("an invitation works only once", async ({ page }) => {
  await page.goto(`/register?code=${encodeURIComponent(readAccounts().primaryCode)}`);
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "already been used" })).toBeVisible();
});
