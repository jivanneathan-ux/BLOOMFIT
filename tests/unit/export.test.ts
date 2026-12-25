import { describe, expect, it } from "vitest";
import { EXPORT_TABLES, buildExportPayload, exportFilename } from "@/lib/export-data";

describe("download my data", () => {
  it("includes every record table she might miss", () => {
    expect(EXPORT_TABLES).toContain("food_entries");
    expect(EXPORT_TABLES).toContain("workout_logs");
    expect(EXPORT_TABLES).toContain("body_measurements");
    expect(EXPORT_TABLES).toContain("personal_messages");
    expect(EXPORT_TABLES).toContain("profiles");
  });

  it("leaves push device registrations out on purpose", () => {
    expect(EXPORT_TABLES).not.toContain("push_subscriptions");
  });

  it("builds a plain JSON file that says what is missing from it", () => {
    const payload = buildExportPayload({
      userId: "her-id",
      exportedAt: "2026-12-25T12:00:00.000Z",
      sections: { profiles: [{ id: "her-id" }], food_entries: [{ id: "e1", calories: 500 }] },
    });
    expect(payload.app).toBe("BLOOMFIT");
    expect(payload.exported_at).toBe("2026-12-25T12:00:00.000Z");
    expect(payload.note).toContain("Progress photo files are not included");
    expect(JSON.parse(JSON.stringify(payload))).toEqual(payload);
  });

  it("names the file by the day it was made", () => {
    expect(exportFilename(new Date("2026-12-25T12:00:00Z"))).toBe("bloomfit-export-2026-12-25.json");
  });
});
