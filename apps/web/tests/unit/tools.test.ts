import { describe, expect, it } from "vitest";
import {
  calculateGpa,
  calculateRequiredAverage,
  getClassification,
  getDefaultScaleForCountryAndUniversity,
  GPA_SCALES,
} from "@/lib/gpa/calculator";
import { legalMoves, parseFen, playMoves, START_FEN } from "@/lib/chess/engine";
import { SL_INSTITUTIONS } from "@/lib/lanka/institutions";

describe("GPA calculator", () => {
  it("computes Sri Lanka 4.0 GPA and classification accurately", () => {
    const res = calculateGpa("sa4", [
      {
        id: "s1",
        name: "Sem 1",
        courses: [
          { id: "1", name: "Math", credits: 3, grade: "A", pct: "", include: true },
          { id: "2", name: "CS", credits: 3, grade: "A-", pct: "", include: true },
          { id: "3", name: "Ignored", credits: 2, grade: "E", pct: "", include: false },
        ],
      },
    ]);
    expect(res.totalCredits).toBe(6);
    expect(res.gpa).toBeCloseTo(3.85, 2);
    expect(getClassification(res.gpa, GPA_SCALES.sa4)).toBe("First Class");

    const need = calculateRequiredAverage(res, 3.9, 6);
    expect(need.status).toBe("reachable");
    expect(need.required).toBeCloseTo(3.95, 2);
  });

  it("defaults Moratuwa to 4.2 scale and supports all 10 international scales", () => {
    expect(
      getDefaultScaleForCountryAndUniversity("Sri Lanka", "University of Moratuwa"),
    ).toBe("lk42");
    expect(
      getDefaultScaleForCountryAndUniversity("Sri Lanka", "University of Colombo"),
    ).toBe("sa4");
    expect(Object.keys(GPA_SCALES)).toHaveLength(10);
    expect(getClassification(72, GPA_SCALES.uk)).toBe("First class");
    expect(getClassification(7.8, GPA_SCALES.in10)).toBe(
      "First class with distinction",
    );
  });
});

describe("Chess engine", () => {
  it("generates 20 legal opening moves and detects Fool's Mate", () => {
    const start = parseFen(START_FEN);
    expect(legalMoves(start)).toHaveLength(20);

    const mate = playMoves(["f2f3", "e7e5", "g2g4", "d8h4"]);
    expect(mate.check).toBe(true);
    expect(mate.over).toEqual({ result: "0-1", reason: "Checkmate" });
  });
});

describe("Sri Lanka institutions", () => {
  it("includes major universities and institutes", () => {
    expect(SL_INSTITUTIONS.some((i) => i.shortName === "UOM")).toBe(true);
    expect(SL_INSTITUTIONS.some((i) => i.shortName === "UCSC")).toBe(true);
    expect(SL_INSTITUTIONS.some((i) => i.shortName === "SLIIT")).toBe(true);
  });
});
