import { expect, main, sessionFile, sheet, test } from "./support";

/** Deleting the accounts is a feature too, so the tests clean up through the app itself. */
for (const person of ["him", "her"] as const) {
  test.describe(person, () => {
    test.use({ storageState: sessionFile(person) });
    test(`${person === "her" ? "she" : "he"} deletes the account and everything in it`, async ({ page }) => {
      await page.goto(person === "her" ? "/settings" : "/supporter");
      await main(page).getByRole("button", { name: "Delete my account" }).click();
      await sheet(page)
        .getByLabel(/Type "DELETE"/)
        .fill("no");
      await sheet(page).getByRole("button", { name: "Delete for good" }).click();
      await expect(sheet(page).getByRole("alert")).toHaveText('Type "DELETE" to confirm.');
      await sheet(page)
        .getByLabel(/Type "DELETE"/)
        .fill("delete");
      await sheet(page).getByRole("button", { name: "Delete for good" }).click();
      await expect(page).toHaveURL(/\/$/);
      await page.goto("/home");
      await expect(page).toHaveURL(/\/login/);
    });
  });
}
