import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { Client } from "pg";

const FOLDER = "test-results/accounts";
const DATABASE_URL =
  process.env.E2E_DATABASE_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

export const PASSWORD = "Garden-2026";
export type Person = "her" | "him";
export const sessionFile = (person: Person) => `${FOLDER}/${person}.json`;

export interface Accounts {
  primaryCode: string;
  supporterCode: string;
  her: string;
  him: string;
}

/** Invitations are only made in the database, so the tests need its address. */
export async function createAccounts(): Promise<Accounts> {
  const { hostname } = new URL(DATABASE_URL);
  if (!["127.0.0.1", "localhost"].includes(hostname) && process.env.E2E_ALLOW_REMOTE !== "true")
    throw new Error(
      `Refusing to test against ${hostname}. Set E2E_ALLOW_REMOTE=true if this is a throwaway database.`,
    );

  const client = new Client(DATABASE_URL);
  await client.connect();
  try {
    const pair = randomUUID();
    const invite = async (role: string, starter: object) => {
      const { rows } = await client.query(
        "select private.create_invite($1::public.app_role, $2::jsonb, $3::uuid, 'e2e', interval '1 day') as code",
        [role, JSON.stringify(starter), pair],
      );
      return rows[0].code as string;
    };
    const run = randomUUID().slice(0, 8);
    const accounts = {
      primaryCode: await invite("primary", {
        display_name: "Rosie 🌷",
        start_weight_kg: 60,
        goal_weight_kg: 54,
        gym: "Petal Gym",
        objectives: ["Stronger legs"],
        training_days_target: 6,
      }),
      supporterCode: await invite("supporter", {}),
      her: `her-${run}@example.com`,
      him: `him-${run}@example.com`,
    };
    mkdirSync(FOLDER, { recursive: true });
    writeFileSync(`${FOLDER}/accounts.json`, JSON.stringify(accounts));
    return accounts;
  } finally {
    await client.end();
  }
}

export const readAccounts = () => JSON.parse(readFileSync(`${FOLDER}/accounts.json`, "utf8")) as Accounts;

/** Not from the app: failed requests are checked by the tests themselves, and Playwright's recorder reads blob images. */
const HARMLESS = /Failed to load resource|Connecting to 'blob:/;

/** Fails a test when the page reports an error, so nothing breaks quietly. */
export const test = base.extend<{ provoked: RegExp | null; watch: void }>({
  /** An error the test causes on purpose. */
  provoked: [null, { option: true }],
  watch: [
    async ({ page, provoked }, use) => {
      const problems: string[] = [];
      const note = (text: string) => {
        if (!HARMLESS.test(text) && !provoked?.test(text)) problems.push(text);
      };
      page.on("pageerror", (error) => note(error.message));
      page.on("console", (message) => {
        if (message.type() === "error") note(message.text());
      });
      await use();
      expect(problems, "errors reported by the browser").toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };

/** The visible page. Next.js keeps earlier pages in the document, hidden. */
export const main = (page: Page): Locator => page.locator("main:visible");
export const sheet = (page: Page): Locator => page.getByRole("dialog");
export const toast = (page: Page, text: string | RegExp) =>
  expect(page.locator("[data-sonner-toast]").filter({ hasText: text }).first()).toBeVisible();

/**
 * Everything that leaves the screen, or the card it sits in, sideways. Both cut it off, so
 * the width of the page alone would not show it. Rows that are meant to be swiped are left out.
 */
export const outsideTheScreen = (page: Page) =>
  page.evaluate(() => {
    const cutOff = (element: Element) => {
      const { left, right, width, height } = element.getBoundingClientRect();
      if (width < 2 || height < 2) return false;
      for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        const { overflowX } = getComputedStyle(parent);
        if (overflowX === "auto" || overflowX === "scroll") return false;
        const box =
          parent === document.body
            ? { left: 0, right: document.documentElement.clientWidth }
            : parent.getBoundingClientRect();
        if (
          (overflowX !== "visible" || parent === document.body) &&
          (left < box.left - 1 || right > box.right + 1)
        )
          return true;
      }
      return false;
    };
    // A button that does not fit its row pokes out of the card, still on the screen.
    const leavesRow = (element: Element) => {
      if (!element.matches("button, a, input, select, textarea")) return false;
      const { position, marginLeft, marginRight } = getComputedStyle(element);
      if (position === "absolute" || position === "fixed") return false;
      if (parseFloat(marginLeft) < 0 || parseFloat(marginRight) < 0) return false;
      if (element.closest(".overflow-x-auto")) return false;
      const { left, right, width } = element.getBoundingClientRect();
      const row = element.parentElement!.getBoundingClientRect();
      return width > 2 && row.width > 2 && (left < row.left - 1 || right > row.right + 1);
    };
    return [...document.body.querySelectorAll("*")]
      .filter(
        (element) =>
          !element.closest("svg, [aria-hidden=true], .sr-only") &&
          element.checkVisibility() &&
          (cutOff(element) || leavesRow(element)),
      )
      .slice(0, 5)
      .map(
        (element) => `${element.tagName.toLowerCase()} "${(element.textContent ?? "").trim().slice(0, 40)}"`,
      );
  });

/** New badges open a small celebration. It is closed so a test can go on. */
export async function closeCelebrations(page: Page) {
  const next = page.getByRole("dialog").getByRole("button", { name: /^(Lovely|Next \()/ });
  await page.waitForTimeout(700);
  while (await next.isVisible()) {
    await next.click();
    await page.waitForTimeout(250);
  }
}

/** A native confirmation is never used, so this is the app's own dialog. */
export const confirmWith = async (page: Page, button: string) => {
  await page.getByRole("alertdialog").getByRole("button", { name: button }).click();
};

export const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).format(new Date());
export const daysAgo = (days: number) =>
  new Date(Date.parse(`${today()}T00:00:00Z`) - days * 864e5).toISOString().slice(0, 10);
