import { confirmWith, daysAgo, expect, main, sessionFile, sheet, test, toast, today } from "./support";

test.use({ storageState: sessionFile("her") });
test.describe.configure({ mode: "serial" });

test("check-ins build a trend, and a higher number is met kindly", async ({ page }) => {
  await page.goto("/progress");
  const progress = main(page);
  await expect(progress.getByText("Your line starts here")).toBeVisible();

  const add = async (date: string, weight: string, waist: string, context?: string) => {
    await progress.getByRole("button", { name: "Add a check-in" }).click();
    await sheet(page).getByLabel("Day").fill(date);
    await sheet(page).getByLabel("Weight").fill(weight);
    await sheet(page).getByLabel("Waist").fill(waist);
    if (context) await sheet(page).getByRole("button", { name: context }).click();
    await sheet(page).getByRole("button", { name: "Save check-in" }).click();
    await expect(sheet(page)).toBeHidden();
  };

  // An empty check-in is explained.
  await progress.getByRole("button", { name: "Add a check-in" }).click();
  await sheet(page).getByRole("button", { name: "Save check-in" }).click();
  await expect(sheet(page).getByText("Add at least one number")).toBeVisible();
  await sheet(page).getByRole("button", { name: "Close" }).click();
  await expect(sheet(page)).toBeHidden();

  await add(daysAgo(10), "59,4", "70");
  await add(daysAgo(3), "58.9", "69.5");
  await add(today(), "59.3", "69.2", "Period or cycle");
  await expect(progress.getByText(/around your cycle is completely normal/)).toBeVisible();
  await expect(progress.getByRole("img", { name: /Trend chart, .* over 3 entries/ })).toBeVisible();
  await progress.getByRole("radio", { name: "Waist" }).click();
  await expect(progress.getByRole("img", { name: /Waist chart, from 70 cm to 69\.2 cm/ })).toBeVisible();

  // The same day twice is explained, editing works, and it is all still there after a reload.
  await progress.getByRole("button", { name: "Add a check-in" }).click();
  await sheet(page).getByLabel("Weight").fill("59");
  await sheet(page).getByRole("button", { name: "Save check-in" }).click();
  await expect(sheet(page).getByText("Already has a check-in")).toBeVisible();
  await sheet(page).getByRole("button", { name: "Close" }).click();
  await expect(sheet(page)).toBeHidden();
  await progress
    .getByRole("button", { name: /^Options for/ })
    .nth(1)
    .click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await sheet(page).getByLabel("Hips").fill("92");
  await sheet(page).getByRole("button", { name: "Save changes" }).click();
  await toast(page, "Changes saved");
  await page.reload();
  await expect(progress.getByText("92 cm")).toBeVisible();
  await expect(progress.getByText("−0.8 cm").first()).toBeVisible();

  await progress
    .getByRole("button", { name: /^Options for/ })
    .nth(1)
    .click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await confirmWith(page, "Delete");
  await expect(progress.getByText("92 cm")).toBeHidden();
});

test("photos stay private, can be compared, and are really deleted", async ({ page, playwright }) => {
  await page.goto("/progress/photos");
  const photos = main(page);

  await photos.getByRole("button", { name: "Add your first photo" }).click();
  await sheet(page)
    .locator("input[type=file]")
    .setInputFiles({ name: "photo.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a picture") });
  await expect(sheet(page).getByRole("alert")).toHaveText(/couldn't be opened/);

  const upload = async (date: string, colour: string) => {
    const picture = await page.evaluate(async (fill) => {
      const canvas = document.createElement("canvas");
      canvas.width = 2400;
      canvas.height = 3200;
      const context = canvas.getContext("2d")!;
      context.fillStyle = fill;
      context.fillRect(0, 0, 2400, 3200);
      return canvas.toDataURL("image/png").split(",")[1];
    }, colour);
    await sheet(page)
      .locator("input[type=file]")
      .setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: Buffer.from(picture, "base64") });
    await expect(sheet(page).getByAltText("Your chosen photo")).toBeVisible();
    await sheet(page).getByLabel("Day").fill(date);
    await sheet(page).getByRole("button", { name: "Save photo" }).click();
    await expect(sheet(page)).toBeHidden();
  };
  await upload(daysAgo(30), "#f4c7d5");
  await photos.getByRole("button", { name: "Add photo" }).click();
  await upload(today(), "#e9e2f7");

  await expect(photos.getByRole("heading", { name: "Then and now" })).toBeVisible();
  await photos.getByRole("slider").press("ArrowRight");
  await photos.getByRole("radio", { name: "Side by side" }).click();
  const image = photos.getByAltText(/^Then/);
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((element: HTMLImageElement) => element.naturalHeight)).toBe(1600);

  // The file opens only with the signed part of the link, never through a public address.
  const signed = (await image.getAttribute("src"))!;
  const outsider = await playwright.request.newContext();
  expect((await outsider.get(signed)).status()).toBe(200);
  expect((await outsider.get(signed.split("?")[0])).ok()).toBe(false);
  expect((await outsider.get(signed.split("?")[0].replace("/object/sign/", "/object/public/"))).ok()).toBe(
    false,
  );

  await photos.getByRole("listitem").getByRole("button").last().click();
  await sheet(page).getByRole("button", { name: "Delete photo" }).click();
  await confirmWith(page, "Delete photo");
  await toast(page, "Photo deleted");
  await expect(photos.getByRole("heading", { name: "Then and now" })).toBeHidden();
  expect((await outsider.get(signed)).ok(), "the deleted file is gone, even with its old link").toBe(false);
  await outsider.dispose();
});

test("weekly and monthly summaries add everything up", async ({ page }) => {
  await page.goto("/progress/reports");
  const report = main(page);
  await expect(report.getByText(/You finished 1 workout/)).toBeVisible();
  await expect(report.getByText("Average calories")).toBeVisible();
  await report.getByRole("radio", { name: "Protein" }).click();
  await expect(report.getByRole("img", { name: /^Protein per day: .+ g/ })).toBeVisible();
  await report.getByRole("link", { name: "Monthly" }).click();
  await expect(page).toHaveURL(/view=month/);
  await expect(report.getByText(/You finished 1 workout/)).toBeVisible();
  await report.getByRole("link", { name: "Previous month" }).click();
  await expect(report.getByRole("heading", { name: /A quiet one|worth keeping/ })).toBeVisible();
});
