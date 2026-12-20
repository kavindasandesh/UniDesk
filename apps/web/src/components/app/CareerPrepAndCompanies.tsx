"use client";

import { useMemo } from "react";
import { Card } from "@unidesk/ui/Card";
import { getCompanyInitials } from "@/components/app/VacancyBadges";
import { SafeMarkdown } from "@/lib/ux/format";
import { getDaysRemaining } from "@/lib/vacancies/dates";

export interface CompanyDirectoryVacancy {
  id: string;
  company: string;
  field: string | null;
  location: string | null;
  deadline: string | null;
}

const PREP_GUIDES: ReadonlyArray<readonly [string, string]> = [
  [
    "Common HR questions",
    `**Tell me about yourself.** Two minutes: present (degree, year, focus), past (one project or internship with a result), future (why this role).
**Why do you want to work here?** Name something specific about the company's products, projects or values, and link it to your experience.
**What are your strengths and weaknesses?** Give one strength with evidence. Pick a real weakness and say what you're doing about it.
**Where do you see yourself in five years?** Show you want to grow in the field; avoid naming another employer.
**Why should we hire you?** Match two or three requirements from the job post to your evidence.
**Do you have any questions for us?** Always yes: ask about the team, the first three months, or how success is measured.`,
  ],
  [
    "Behavioral questions and the STAR method",
    `Interviewers ask "Tell me about a time when…" to see how you have behaved in real situations. Structure every answer with **STAR**:
- **Situation**: one or two sentences of context (course, project, team size).
- **Task**: what you were responsible for.
- **Action**: what you personally did, in specific steps. This should be the longest part.
- **Result**: the outcome, with a number if possible, and what you learned.

Prepare six adaptable stories: a team conflict, a setback, leadership, a tight deadline, solving a technical problem, and going beyond what was asked.`,
  ],
  [
    "Technical interview themes by field",
    `- **Mechanical**: stress and strain, failure theories, fatigue, thermodynamic cycles, heat transfer modes, material selection, manufacturing processes, GD&T, CAD workflow.
- **Electrical and electronic**: circuit analysis, op-amps, power electronics basics, microcontrollers, communication protocols (UART, I2C, SPI), control systems, PCB design.
- **Software and computing**: data structures, algorithm complexity, OOP, databases and SQL, REST APIs, Git, testing, system design basics.
- **Civil**: structural analysis, concrete and steel design, soil mechanics, surveying, construction management, codes of practice.
- **Data and AI**: statistics, data cleaning, supervised vs unsupervised learning, overfitting, evaluation metrics, Python and SQL.`,
  ],
  [
    "CV checklist",
    `- One page for undergraduates, two pages maximum.
- Contact details, LinkedIn and a portfolio or GitHub link at the top.
- Education with cumulative GPA (if strong), relevant modules and expected graduation.
- Projects: what you built, tools used, and a measurable result.
- Experience and internships with action verbs: designed, built, reduced, led.
- Skills grouped clearly: technical tools, software, languages.
- Export as PDF named \`Firstname-Lastname-CV.pdf\`.`,
  ],
  [
    "Interview day tips",
    `- Research the company's recent news, products and engineering stack.
- Re-read the job post and your own CV; expect questions on any line you wrote.
- For online interviews: test camera and microphone early, use a quiet space, and silence notifications.
- Arrive or log in ten minutes early and send a concise thank-you email within 24 hours.`,
  ],
  [
    "Communication skills",
    `- Pause for two seconds before answering so your reply is structured.
- Lead with the direct answer, then give supporting evidence.
- Keep most answers under two minutes and replace filler words with brief pauses.
- Check alignment with: "Does that cover what you were looking for?"`,
  ],
];

export function CareerCompaniesTab({
  vacancies,
  onSelectCompany,
}: {
  vacancies: readonly CompanyDirectoryVacancy[];
  onSelectCompany: (company: string) => void;
}) {
  const companies = useMemo(() => {
    const map = new Map<
      string,
      { name: string; total: number; open: number; fields: Set<string>; locations: Set<string> }
    >();

    vacancies.forEach((v) => {
      const entry = map.get(v.company) ?? {
        name: v.company,
        total: 0,
        open: 0,
        fields: new Set<string>(),
        locations: new Set<string>(),
      };
      entry.total += 1;
      const d = getDaysRemaining(v.deadline);
      if (d === null || d >= 0) entry.open += 1;
      if (v.field) entry.fields.add(v.field);
      if (v.location) entry.locations.add(v.location);
      map.set(v.company, entry);
    });

    return Array.from(map.values()).sort(
      (a, b) => b.open - a.open || a.name.localeCompare(b.name),
    );
  }, [vacancies]);

  if (companies.length === 0) {
    return (
      <Card className="p-8 text-center">
        <h2 className="text-[18px] font-semibold text-[var(--text)]">
          No companies listed yet
        </h2>
        <p className="mt-1 text-[15px] text-[var(--text-muted)]">
          Companies appear automatically here when opportunities are published.
        </p>
      </Card>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {companies.map((co) => (
        <button
          key={co.name}
          type="button"
          onClick={() => onSelectCompany(co.name)}
          className="flex flex-col items-start gap-3 rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-5 text-left transition-colors hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--accent-bg)] font-mono text-[13px] font-bold text-[var(--accent-text)]">
              {getCompanyInitials(co.name)}
            </span>
            <div>
              <p className="text-[16px] font-bold text-[var(--text)]">{co.name}</p>
              <p className="text-[13px] text-[var(--text-muted)]">
                {Array.from(co.fields).slice(0, 2).join(" · ") || "Hiring on UniDesk"}
              </p>
            </div>
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
            <span className="rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-bg)] px-2.5 py-0.5 font-mono text-[12px] font-bold text-[var(--accent-text)]">
              {co.open} open
            </span>
            {Array.from(co.locations)
              .slice(0, 1)
              .map((loc) => (
                <span
                  key={loc}
                  className="rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--text-muted)]"
                >
                  {loc}
                </span>
              ))}
          </div>
        </button>
      ))}
    </div>
  );
}

export function CareerPrepGuidesTab() {
  return (
    <div className="space-y-3">
      <Card className="p-5">
        <h2 className="text-[18px] font-semibold text-[var(--text)]">
          CV &amp; Interview Preparation Guides
        </h2>
        <p className="mt-1 text-[14px] text-[var(--text-muted)]">
          Practical preparation checklists for Sri Lankan engineering, IT, science, and management
          internships.
        </p>
      </Card>

      {PREP_GUIDES.map(([title, body], idx) => (
        <details
          key={title}
          open={idx === 0}
          className="rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-5"
        >
          <summary className="cursor-pointer text-[16px] font-semibold text-[var(--text)]">
            {title}
          </summary>
          <div className="mt-3 border-t border-[var(--border)] pt-3">
            <SafeMarkdown source={body} />
          </div>
        </details>
      ))}
    </div>
  );
}
