export type VacancyType =
  | "Internship"
  | "Industrial training"
  | "Graduate"
  | "Part-time"
  | "Entry-level";

export type ApplicationStatus =
  | "Saved"
  | "Applied"
  | "Interview"
  | "Offer"
  | "Rejected";

export interface MockVacancy {
  id: string;
  title: string;
  company: string;
  type: VacancyType;
  field: string;
  location: string;
  /** ISO date YYYY-MM-DD, or null for rolling applications. */
  deadline: string | null;
  postedAt: string;
  eligibility: string;
  companyAbout: string;
  description: string[];
  applyUrl: string;
}

export const VACANCY_TYPES: readonly VacancyType[] = [
  "Internship",
  "Industrial training",
  "Graduate",
  "Part-time",
  "Entry-level",
];

export const APPLICATION_STATUSES: readonly ApplicationStatus[] = [
  "Saved",
  "Applied",
  "Interview",
  "Offer",
  "Rejected",
];

/**
 * Step 2 mock vacancies. Replaced by PostgreSQL/Drizzle queries in Step 3c.
 */
export const MOCK_VACANCIES: readonly MockVacancy[] = [
  {
    id: "vac-wso2-swe-intern",
    title: "Software Engineering Intern",
    company: "WSO2",
    type: "Internship",
    field: "Software & Computing",
    location: "Colombo 03 · Hybrid",
    deadline: "2026-12-16",
    postedAt: "2026-12-01",
    eligibility:
      "3rd-year or final-year Computer Science, Software Engineering, or IT undergraduates.",
    companyAbout:
      "Enterprise open-source API management, identity, and cloud-native integration software built in Sri Lanka for global engineering teams.",
    description: [
      "Work alongside platform engineering squads building distributed API gateway and identity components in Go, Java, and TypeScript.",
      "You will pair-program on production pull requests, write automated integration tests, and present a capstone demo to your mentor team.",
    ],
    applyUrl: "https://wso2.com/careers/",
  },
  {
    id: "vac-lseg-grad-tech",
    title: "Technology Graduate Analyst",
    company: "LSEG Technology",
    type: "Graduate",
    field: "Software & Computing",
    location: "Malabe · Hybrid",
    deadline: "2026-12-20",
    postedAt: "2026-11-28",
    eligibility:
      "Final-year undergraduates or recent graduates in Computing, Engineering, or Mathematics.",
    companyAbout:
      "Develops high-throughput capital markets trading, clearing, and real-time market data platforms.",
    description: [
      "Join a 12-month rotational graduate cohort covering low-latency matching engines, cloud infrastructure, and site reliability engineering.",
      "Includes structured technical mentoring, financial market domain workshops, and full-time placement.",
    ],
    applyUrl: "https://www.lseg.com/en/careers",
  },
  {
    id: "vac-mas-ie-training",
    title: "Industrial Engineering Trainee",
    company: "MAS Holdings",
    type: "Industrial training",
    field: "Mechanical & Manufacturing",
    location: "Biyagama · On-site",
    deadline: "2026-12-14",
    postedAt: "2026-12-03",
    eligibility:
      "Undergraduates eligible for 6-month university industrial placement in Mechanical, Production, or Industrial Engineering.",
    companyAbout:
      "Sri Lanka's largest apparel tech and sustainable manufacturing group operating smart factories across the region.",
    description: [
      "Support lean line-balancing studies, automated cutting-room workflow optimization, and energy-efficiency audits on the manufacturing floor.",
      "Ideal for students completing their university-mandated industrial training semester.",
    ],
    applyUrl: "https://www.masholdings.com/careers/",
  },
  {
    id: "vac-dialog-rf-intern",
    title: "Telecom & Network Engineering Intern",
    company: "Dialog Axiata",
    type: "Industrial training",
    field: "Electrical & Electronic",
    location: "Colombo 02 · On-site",
    deadline: "2026-12-24",
    postedAt: "2026-12-02",
    eligibility:
      "Electrical, Electronic, or Telecommunication Engineering undergraduates entering industrial training.",
    companyAbout:
      "Sri Lanka's leading connectivity provider operating 4G/5G radio networks, fibre backhaul, and enterprise cloud services.",
    description: [
      "Assist radio network planning engineers with drive-test KPI analysis, 5G trial site telemetry, and core network resilience checks.",
      "Gain hands-on exposure to carrier-grade telemetry tooling and field operations.",
    ],
    applyUrl: "https://www.dialog.lk/careers",
  },
  {
    id: "vac-maga-civil-trainee",
    title: "Civil Site Engineering Trainee",
    company: "Maga Engineering",
    type: "Industrial training",
    field: "Civil & Construction",
    location: "Peliyagoda · On-site",
    deadline: "2026-12-28",
    postedAt: "2026-11-25",
    eligibility:
      "3rd-year Civil Engineering undergraduates requiring IESL-recognized industrial training.",
    companyAbout:
      "Major Sri Lankan civil and infrastructure contractor delivering highways, water supply, and high-rise commercial builds.",
    description: [
      "Shadow resident site engineers on structural concrete pours, bar-bending schedule verification, QA/QC lab testing, and quantity surveying.",
    ],
    applyUrl: "https://www.maga.lk/careers/",
  },
  {
    id: "vac-johnkeells-finance-intern",
    title: "Corporate Finance & Analytics Intern",
    company: "John Keells Holdings",
    type: "Internship",
    field: "Finance & Business",
    location: "Colombo 02 · Hybrid",
    deadline: "2027-01-05",
    postedAt: "2026-12-05",
    eligibility:
      "Undergraduates in Finance, Management, Economics, or Industrial Statistics with strong spreadsheet modelling skills.",
    companyAbout:
      "Diversified Sri Lankan conglomerate spanning leisure, retail, transportation, financial services, and IT.",
    description: [
      "Prepare sector benchmarking models, monthly management reporting packs, and working-capital sensitivity analyses for group finance leads.",
    ],
    applyUrl: "https://www.keells.com/careers/",
  },
  {
    id: "vac-sysco-qa-parttime",
    title: "Part-Time QA Automation Associate",
    company: "Sysco LABS",
    type: "Part-time",
    field: "Software & Computing",
    location: "Colombo 03 · Remote-friendly",
    deadline: null,
    postedAt: "2026-12-04",
    eligibility:
      "3rd or 4th year undergraduates available 20 hours/week alongside lectures.",
    companyAbout:
      "Technology innovation centre building digital commerce, supply chain, and analytics platforms for global foodservice.",
    description: [
      "Write end-to-end Playwright and API regression suites for customer-facing ordering workflows.",
      "Flexible hours structured around semester exam schedules.",
    ],
    applyUrl: "https://syscolabs.lk/careers/",
  },
  {
    id: "vac-vega-embedded-entry",
    title: "Junior Embedded Firmware Engineer",
    company: "Vega Innovations",
    type: "Entry-level",
    field: "Electrical & Electronic",
    location: "Colombo 10 · On-site",
    deadline: "2027-01-12",
    postedAt: "2026-12-06",
    eligibility:
      "Fresh graduates or final-semester students in Electronic, Mechatronics, or Computer Engineering.",
    companyAbout:
      "Sri Lankan EV powertrain, battery management system, and automotive electronics R&D engineering company.",
    description: [
      "Develop real-time C/C++ firmware on STM32 microcontrollers, CAN bus diagnostics, and hardware-in-the-loop test harnesses for EV subsystems.",
    ],
    applyUrl: "https://www.vega.lk/careers",
  },
  {
    id: "vac-hemas-rd-intern",
    title: "Pharmaceutical Quality & R&D Intern",
    company: "Hemas Pharmaceuticals",
    type: "Internship",
    field: "Science & Health",
    location: "Homagama · On-site",
    deadline: "2026-12-10",
    postedAt: "2026-11-18",
    eligibility:
      "Applied Sciences, Chemistry, or Pharmacy undergraduates.",
    companyAbout:
      "Healthcare and consumer products group operating GMP-certified pharmaceutical manufacturing facilities in Sri Lanka.",
    description: [
      "Assist formulation stability testing, HPLC analytical documentation, and GMP quality assurance reviews.",
    ],
    applyUrl: "https://hemas.com/careers",
  },
];

export const MOCK_VACANCY_FIELDS: readonly string[] = Array.from(
  new Set(MOCK_VACANCIES.map((v) => v.field)),
).sort();

export function getVacancyById(id: string): MockVacancy | undefined {
  return MOCK_VACANCIES.find((vacancy) => vacancy.id === id);
}

/**
 * Computes whole days remaining until deadline relative to today (local midnight).
 * Returns null for rolling vacancies (no deadline).
 */
export function getDaysRemaining(
  deadline: string | null,
  referenceDate: Date = new Date(),
): number | null {
  if (!deadline) {
    return null;
  }

  const [year, month, day] = deadline.split("-").map(Number);
  if (!year || !month || !day) {
    return null;
  }

  const targetUtc = Date.UTC(year, month - 1, day);
  const refUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  return Math.round((targetUtc - refUtc) / 86_400_000);
}

export function formatDeadlineLabel(daysRemaining: number | null): {
  label: string;
  tone: "rolling" | "closed" | "urgent" | "open";
} {
  if (daysRemaining === null) {
    return { label: "Rolling", tone: "rolling" };
  }
  if (daysRemaining < 0) {
    return { label: "Closed", tone: "closed" };
  }
  if (daysRemaining === 0) {
    return { label: "Closes today", tone: "urgent" };
  }
  if (daysRemaining === 1) {
    return { label: "1 day left", tone: "urgent" };
  }
  if (daysRemaining <= 7) {
    return { label: `${daysRemaining} days left`, tone: "urgent" };
  }
  return { label: `${daysRemaining} days left`, tone: "open" };
}
