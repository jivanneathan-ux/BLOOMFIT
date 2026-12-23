import { PASSWORD, expect, main, readAccounts, sessionFile, test } from "./support";

test("signing in, staying signed in after a reload, and signing out", async ({ page }) => {
  const { her } = readAccounts();
  await page.goto("/workouts");
  await expect(page).toHaveURL(/\/login\?next=%2Fworkouts$/);

  await page.getByLabel("Email").fill(her);
  await page.getByLabel("Password", { exact: true }).fill("wrong-password-1");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "don't match" })).toBeVisible();

  await page.getByLabel("Email").fill(her);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  // Back to the page she wanted.
  await expect(page).toHaveURL(/\/workouts$/);
  await page.reload();
  await expect(main(page).getByRole("heading", { level: 1, name: "Workouts" })).toBeVisible();

  const answer = await page.goto("/profile");
  expect(answer?.headers()["cache-control"]).toContain("no-store");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/login/);
});

test("asking for a new password gives nothing away", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill("nobody-here@example.com");
  await page.getByRole("button", { name: /Send/ }).click();
  await expect(page.getByRole("heading", { name: "Check your inbox" })).toBeVisible();
  // Choosing a new password needs the link from the email.
  await page.goto("/reset-password");
  await expect(page).toHaveURL(/\/login/);
});

test("a used email link says so, and stays on the address she opened", async ({ page, request }) => {
  const link = "/auth/confirm?token_hash=used-before&type=recovery";
  // With a host in it, a server that goes by another name would send her away from her new session.
  const answer = await request.get(link, { maxRedirects: 0 });
  expect(answer.headers().location).toBe("/login?notice=reset-expired");
  await page.goto(link);
  await expect(page.getByText(/link has expired/i)).toBeVisible();
});

test.describe("each person has their own space", () => {
  test.describe("him", () => {
    test.use({ storageState: sessionFile("him") });
    test("he cannot open any of her pages", async ({ page }) => {
      for (const path of [
        "/home",
        "/nutrition",
        "/progress",
        "/progress/photos",
        "/progress/reports",
        "/workouts",
        "/habits",
        "/settings",
      ]) {
        await page.goto(path);
        await expect(page, path).toHaveURL(/\/supporter$/);
      }
    });
  });
  test.describe("her", () => {
    test.use({ storageState: sessionFile("her") });
    test("being signed in is not enough to set a new password without the old one", async ({ page }) => {
      await page.goto("/reset-password");
      await page.getByLabel("New password", { exact: true }).fill("Another-pass-1");
      await page.getByLabel("Once more").fill("Another-pass-1");
      await page.getByRole("button", { name: "Save and continue" }).click();
      await expect(page.getByRole("alert").filter({ hasText: "expired" })).toBeVisible();
    });
    test("she is sent home from his page and from the front door", async ({ page }) => {
      await page.goto("/supporter");
      await expect(page).toHaveURL(/\/home$/);
      await page.goto("/login");
      await expect(page).toHaveURL(/\/home$/);
    });
  });
});
