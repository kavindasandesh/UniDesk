import { describe, expect, it } from "vitest";
import { reportActionSchema } from "../src/lib/report-validation";

describe("report actions", () => {
  it("requires a resolution note of at least 10 characters", () => {
    expect(
      reportActionSchema.safeParse({
        reportId: "00000000-0000-4000-8000-000000000001",
        action: "dismiss",
        note: "too short",
      }).success,
    ).toBe(false);
  });

  it("accepts each supported report action with a valid note", () => {
    for (const action of ["dismiss", "hide_vacancy", "delete_vacancy"]) {
      expect(
        reportActionSchema.safeParse({
          reportId: "00000000-0000-4000-8000-000000000001",
          action,
          note: "Reviewed and resolved this report.",
        }).success,
      ).toBe(true);
    }
  });
});
