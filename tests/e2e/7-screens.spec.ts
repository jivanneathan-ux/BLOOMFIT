import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, main, outsideTheScreen, sessionFile, test } from "./support";

const HER_PAGES = [
  "/home",
  "/nutrition",
  "/nutrition/foods",
  "/meals",
  "/workouts",
  "/workouts/plan",
  "/workouts/history",
  "/workouts/exercises/hip-thrust",
  "/progress",
  "/progress/photos",
  "/progress/reports",
  "/progress/reports?view=month",
  "/water",
  "/habits",
  "/garden",
  "/notes",
  "/profile",
  "/profile/edit",
  "/settings",
];

async function fits(page: Page, path: string) {
  await page.goto(path);
  await expect(main(page).getByRole("heading", { level: 1 }).first(), path).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(await outsideTheScreen(page), `${path} is wider than the screen`).toEqual([]);
}

/** Nothing may stick out sideways, and the page has to pass the WCAG 2.1 AA checks. */
async function inspect(page: Page, path: string) {
  await fits(page, path);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(
    violations.map(
      ({ id, nodes }) =>
        `${id}: ${nodes
          .slice(0, 3)
          .map((node) => node.target.join(" "))
          .join(" | ")}`,
    ),
    path,
  ).toEqual([]);
}

test.describe("her pages", () => {
  test.use({ storageState: sessionFile("her") });
  for (const path of HER_PAGES)
    test(`${path} fits and is accessible`, async ({ page }) => inspect(page, path));
});

// An iPhone SE, or any iPhone with larger text and buttons switched on.
test.describe("the smallest phones", () => {
  test.use({ storageState: sessionFile("her"), viewport: { width: 320, height: 568 } });
  test.skip(({ isMobile }) => !isMobile, "only for phones");
  for (const path of HER_PAGES) test(`${path} fits`, async ({ page }) => fits(page, path));
});

test.describe("night mode", () => {
  test.use({ storageState: sessionFile("her") });
  for (const path of [
    "/home",
    "/meals",
    "/workouts",
    "/progress",
    "/water",
    "/habits",
    "/garden",
    "/settings",
  ])
    test(`${path} keeps its contrast`, async ({ page }) => {
      await page.addInitScript(() => {
        // Keeps the night look whatever her profile says, without changing it.
        const night = () => document.documentElement?.setAttribute("data-theme", "night");
        new MutationObserver(
          () => document.documentElement.getAttribute("data-theme") === "night" || night(),
        ).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-theme"] });
        document.addEventListener("DOMContentLoaded", night);
      });
      await inspect(page, path);
    });
});

test.describe("wrong addresses", () => {
  // React reports it when a page turns out not to exist while it is already being sent.
  test.use({ storageState: sessionFile("her"), provoked: /React error #419/ });
  const paths = [
    "/no-such-page",
    "/workouts/exercises/no-such-exercise",
    "/workouts/session/00000000-0000-4000-8000-000000000000",
  ];
  for (const path of paths)
    test(`${path} is explained and leads home`, async ({ page }) => {
      await inspect(page, path);
      await expect(main(page).getByRole("heading", { name: "Nothing grows here" })).toBeVisible();
      await main(page).getByRole("link", { name: "Take me home" }).click();
      await expect(page).toHaveURL(/\/home$/);
    });
});

test.describe("his page", () => {
  test.use({ storageState: sessionFile("him") });
  test("/supporter fits and is accessible", async ({ page }) => inspect(page, "/supporter"));
});

test.describe("public pages", () => {
  for (const path of ["/", "/login", "/register", "/forgot-password", "/offline"])
    test(`${path} fits and is accessible`, async ({ page }) => inspect(page, path));
});
