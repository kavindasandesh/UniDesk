export type GpaScaleId =
  | "sa4"
  | "lk42"
  | "us4"
  | "ca43"
  | "ng5"
  | "in10"
  | "au7"
  | "eu5"
  | "uk"
  | "pct";

export interface GpaScale {
  id: GpaScaleId;
  name: string;
  max: number;
  pct?: boolean;
  grades?: ReadonlyArray<readonly [string, number]>;
  classes: ReadonlyArray<readonly [number, string]>;
}

export const GPA_SCALES: Record<GpaScaleId, GpaScale> = {
  sa4: {
    id: "sa4",
    name: "Sri Lanka · 4.0 scale (A+ and A = 4.0)",
    max: 4,
    grades: [
      ["A+", 4], ["A", 4], ["A-", 3.7], ["B+", 3.3], ["B", 3], ["B-", 2.7],
      ["C+", 2.3], ["C", 2], ["C-", 1.7], ["D+", 1.3], ["D", 1], ["E", 0],
    ],
    classes: [
      [3.7, "First Class"],
      [3.3, "Second Class (Upper Division)"],
      [3, "Second Class (Lower Division)"],
      [2, "Pass"],
      [0, "Below pass"],
    ],
  },
  lk42: {
    id: "lk42",
    name: "Sri Lanka · 4.2 scale (A+ = 4.2)",
    max: 4.2,
    grades: [
      ["A+", 4.2], ["A", 4], ["A-", 3.7], ["B+", 3.3], ["B", 3], ["B-", 2.7],
      ["C+", 2.3], ["C", 2], ["C-", 1.7], ["D+", 1.3], ["D", 1], ["E", 0],
    ],
    classes: [
      [3.7, "First Class"],
      [3.3, "Second Class (Upper Division)"],
      [3, "Second Class (Lower Division)"],
      [2, "Pass"],
      [0, "Below pass"],
    ],
  },
  us4: {
    id: "us4",
    name: "4.0 · A to F (US)",
    max: 4,
    grades: [
      ["A+", 4], ["A", 4], ["A-", 3.7], ["B+", 3.3], ["B", 3], ["B-", 2.7],
      ["C+", 2.3], ["C", 2], ["C-", 1.7], ["D+", 1.3], ["D", 1], ["F", 0],
    ],
    classes: [
      [3.5, "Dean's list range"],
      [3, "Good standing"],
      [2, "Satisfactory"],
      [0, "Academic warning"],
    ],
  },
  ca43: {
    id: "ca43",
    name: "4.3 · A+ to F (Canada, Korea)",
    max: 4.3,
    grades: [
      ["A+", 4.3], ["A", 4], ["A-", 3.7], ["B+", 3.3], ["B", 3], ["B-", 2.7],
      ["C+", 2.3], ["C", 2], ["C-", 1.7], ["D+", 1.3], ["D", 1], ["F", 0],
    ],
    classes: [
      [3.7, "Excellent"],
      [3, "Good"],
      [2, "Satisfactory"],
      [0, "Below satisfactory"],
    ],
  },
  ng5: {
    id: "ng5",
    name: "5.0 · A to F (West Africa)",
    max: 5,
    grades: [["A", 5], ["B", 4], ["C", 3], ["D", 2], ["E", 1], ["F", 0]],
    classes: [
      [4.5, "First class"],
      [3.5, "Second class upper"],
      [2.4, "Second class lower"],
      [1.5, "Third class"],
      [1, "Pass"],
      [0, "Fail"],
    ],
  },
  in10: {
    id: "in10",
    name: "10-point CGPA (India)",
    max: 10,
    grades: [["O", 10], ["A+", 9], ["A", 8], ["B+", 7], ["B", 6], ["C", 5], ["P", 4], ["F", 0]],
    classes: [
      [7.5, "First class with distinction"],
      [6.5, "First class"],
      [5.5, "Second class"],
      [4, "Pass"],
      [0, "Fail"],
    ],
  },
  au7: {
    id: "au7",
    name: "7-point GPA (Australia)",
    max: 7,
    grades: [["HD", 7], ["D", 6], ["C", 5], ["P", 4], ["F", 0]],
    classes: [
      [6, "Distinction average"],
      [5, "Credit average"],
      [4, "Pass average"],
      [0, "Below pass"],
    ],
  },
  eu5: {
    id: "eu5",
    name: "5.0 · 5 to 0 (Nordic, ECTS)",
    max: 5,
    grades: [["5 (A)", 5], ["4 (B)", 4], ["3 (C)", 3], ["2 (D)", 2], ["1 (E)", 1], ["0 (F)", 0]],
    classes: [
      [4.5, "Excellent"],
      [3.5, "Very good"],
      [2.5, "Good"],
      [1, "Pass"],
      [0, "Fail"],
    ],
  },
  uk: {
    id: "uk",
    name: "Percentage marks (UK honours)",
    max: 100,
    pct: true,
    classes: [
      [70, "First class"],
      [60, "Upper second (2:1)"],
      [50, "Lower second (2:2)"],
      [40, "Third class"],
      [0, "Fail"],
    ],
  },
  pct: {
    id: "pct",
    name: "Percentage average (any system)",
    max: 100,
    pct: true,
    classes: [
      [85, "Excellent"],
      [70, "Very good"],
      [55, "Good"],
      [40, "Pass"],
      [0, "Fail"],
    ],
  },
};

const SCALE_OF_COUNTRY: Record<string, GpaScaleId> = {
  "Sri Lanka": "sa4",
  India: "in10",
  Pakistan: "sa4",
  Bangladesh: "sa4",
  Nepal: "sa4",
  "United Kingdom": "uk",
  Ireland: "uk",
  "United States": "us4",
  Canada: "ca43",
  "South Korea": "ca43",
  Australia: "au7",
  "New Zealand": "au7",
  Nigeria: "ng5",
  Ghana: "ng5",
  Sweden: "eu5",
  Finland: "eu5",
};

export function getDefaultScaleForCountryAndUniversity(
  country?: string,
  university?: string,
): GpaScaleId {
  if (university && /moratuwa/i.test(university)) {
    return "lk42";
  }
  return (country ? SCALE_OF_COUNTRY[country] : undefined) ?? "sa4";
}

export interface GpaCourse {
  id: string;
  name: string;
  credits: number;
  grade: string;
  pct: string;
  include: boolean;
}

export interface GpaSemester {
  id: string;
  name: string;
  courses: GpaCourse[];
}

export interface GpaSummary {
  scale: GpaScale;
  semesters: Array<{ id: string; gpa: number | null; credits: number }>;
  gpa: number | null;
  totalCredits: number;
  qualityPoints: number;
}

export function calculateGpa(
  scaleId: GpaScaleId,
  semesters: readonly GpaSemester[],
): GpaSummary {
  const scale = GPA_SCALES[scaleId] ?? GPA_SCALES.sa4;
  const gradeMap = new Map((scale.grades ?? []).map(([g, pts]) => [g, pts]));
  let totalQ = 0;
  let totalC = 0;

  const semResults = semesters.map((sem) => {
    let q = 0;
    let c = 0;
    for (const course of sem.courses) {
      const cr = Number(course.credits) || 0;
      if (cr <= 0 || !course.include) continue;
      let value: number | null = null;
      if (scale.pct) {
        if (course.pct.trim() !== "" && !Number.isNaN(Number(course.pct))) {
          value = Math.min(100, Math.max(0, Number(course.pct)));
        }
      } else if (gradeMap.has(course.grade)) {
        value = gradeMap.get(course.grade) ?? null;
      }
      if (value === null) continue;
      q += value * cr;
      c += cr;
    }
    totalQ += q;
    totalC += c;
    return { id: sem.id, gpa: c > 0 ? q / c : null, credits: c };
  });

  return {
    scale,
    semesters: semResults,
    gpa: totalC > 0 ? totalQ / totalC : null,
    totalCredits: totalC,
    qualityPoints: totalQ,
  };
}

export function formatGpa(value: number | null, scale: GpaScale): string {
  if (value === null) return "—";
  return scale.pct ? `${value.toFixed(1)}%` : value.toFixed(2);
}

export function getClassification(value: number | null, scale: GpaScale): string {
  if (value === null) return "Add grades to see your standing";
  const match = scale.classes.find(([threshold]) => value >= threshold - 1e-9);
  return (match ?? scale.classes[scale.classes.length - 1])![1];
}

export function calculateRequiredAverage(
  summary: GpaSummary,
  target: number,
  remainingCredits: number,
): { status: "reachable" | "secured" | "impossible"; required: number } {
  const req =
    (target * (summary.totalCredits + remainingCredits) - summary.qualityPoints) /
    remainingCredits;
  if (req > summary.scale.max) {
    return { status: "impossible", required: req };
  }
  const lowestPass = summary.scale.pct
    ? 0
    : (summary.scale.grades?.[summary.scale.grades.length - 1]?.[1] ?? 0);
  if (req <= 0 || (!summary.scale.pct && req <= lowestPass)) {
    return { status: "secured", required: req };
  }
  return { status: "reachable", required: req };
}
