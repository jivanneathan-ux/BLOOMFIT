import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/auth/paths";
import {
  addDays,
  addMonths,
  dateInZone,
  diffDays,
  endOfMonth,
  formatRange,
  greetingFor,
  minutesInZone,
  isIsoDate,
  relativeDay,
  startOfWeek,
  weekDates,
  weekdayOf,
} from "@/lib/dates";

describe("her calendar", () => {
  it("uses her time zone, not the server's", () => {
    const lateEveningUtc = new Date("2026-12-22T17:30:00Z");
    expect(dateInZone("Asia/Kuala_Lumpur", lateEveningUtc)).toBe("2026-12-23");
    expect(Math.floor(minutesInZone("Asia/Kuala_Lumpur", lateEveningUtc) / 60)).toBe(1);
    expect(dateInZone("America/New_York", lateEveningUtc)).toBe("2026-12-22");
  });
  it("starts weeks on Monday", () => {
    expect(weekdayOf("2026-12-27")).toBe(7);
    expect(startOfWeek("2026-12-27")).toBe("2026-12-21");
    expect(weekDates("2026-12-22")).toEqual([
      "2026-12-21",
      "2026-12-22",
      "2026-12-23",
      "2026-12-24",
      "2026-12-25",
      "2026-12-26",
      "2026-12-27",
    ]);
  });
  it("crosses months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-01");
    expect(endOfMonth("2028-02-10")).toBe("2028-02-29");
    expect(diffDays("2026-12-22", "2027-01-01")).toBe(10);
  });
  it("rejects impossible dates", () => {
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-2-3")).toBe(false);
    expect(isIsoDate("2026-12-22")).toBe(true);
    expect(isIsoDate(["2026-12-22"])).toBe(false);
  });
  it("speaks naturally", () => {
    expect(relativeDay("2026-12-22", "2026-12-22")).toBe("Today");
    expect(relativeDay("2026-12-21", "2026-12-22")).toBe("Yesterday");
    expect(formatRange("2026-12-21", "2026-12-27")).toBe("21–27 Dec");
    expect(formatRange("2026-12-28", "2027-01-03")).toBe("28 Dec – 3 Jan");
    expect([8, 14, 20, 2].map(greetingFor)).toEqual([
      "Good morning",
      "Good afternoon",
      "Good evening",
      "Hello",
    ]);
  });
});

describe("where login may send you", () => {
  it("only stays inside the app", () => {
    for (const bad of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "/auth/sign-out",
      "/login",
      "",
      null,
    ]) {
      expect(safeNextPath(bad)).toBe("/home");
    }
    expect(safeNextPath("/meals?week=2026-12-21")).toBe("/meals?week=2026-12-21");
  });
});
