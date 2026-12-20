"use client";

import { use } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import {
  APPLICATION_STATUS_LABELS,
  useCareerState,
} from "@/components/app/CareerStateProvider";
import {
  DeadlineBadge,
  getCompanyInitials,
} from "@/components/app/VacancyBadges";
import {
  APPLICATION_STATUS_VALUES,
  type ApplicationStatusValue,
} from "@unidesk/validation/applications";

export default function VacancyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const {
    vacancies,
    isSaved,
    toggleSave,
    getApplicationForVacancy,
    trackVacancyApplication,
    changeApplicationStatus,
    removeApplication,
  } = useCareerState();

  const vacancy = vacancies.find((item) => item.id === id);
  if (!vacancy) {
    notFound();
  }

  const saved = isSaved(vacancy.id);
  const trackedApp = getApplicationForVacancy(vacancy.id);
  const paragraphs = vacancy.description
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/career-hub"
          className="inline-flex min-h-[44px] items-center rounded-full px-2 text-[14px] font-bold text-[var(--accent-text)] underline underline-offset-4 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
        >
          ← Back to Career Hub
        </Link>
      </div>

      <Card className="flex flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] border-[1.5px] border-[var(--edge)] bg-[var(--accent-bg)] font-mono text-[16px] font-bold text-[var(--accent-text)]"
            >
              {getCompanyInitials(vacancy.company)}
            </span>

            <div className="flex flex-col gap-1">
              <h1 className="text-[24px] font-bold leading-tight text-[var(--text)] sm:text-[32px]">
                {vacancy.title}
              </h1>
              <p className="text-[16px] text-[var(--text-muted)]">
                {vacancy.company}
                {vacancy.location ? ` · ${vacancy.location}` : ""}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-1 text-[12px] font-bold text-[var(--text)]">
                  {vacancy.type}
                </span>
                {vacancy.field && (
                  <span className="rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-1 text-[12px] font-medium text-[var(--text-muted)]">
                    {vacancy.field}
                  </span>
                )}
                <DeadlineBadge deadline={vacancy.deadline} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              aria-pressed={saved}
              onClick={() => void toggleSave(vacancy.id)}
            >
              {saved ? "Saved" : "Save"}
            </Button>

            <a
              href={vacancy.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill)] px-5 py-2.5 text-[15px] font-bold text-[var(--on-accent-fill)] no-underline transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              Apply on official site
            </a>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-4 rounded-[16px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-4 sm:grid-cols-3">
          <div>
            <dt className="text-[12px] font-medium text-[var(--text-muted)]">
              Closing date
            </dt>
            <dd className="mt-1 font-mono text-[14px] text-[var(--text)]">
              {vacancy.deadline ?? "Rolling applications"}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-[var(--text-muted)]">
              Posted
            </dt>
            <dd className="mt-1 font-mono text-[14px] text-[var(--text)]">
              {new Date(vacancy.createdAt).toISOString().slice(0, 10)}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-[var(--text-muted)]">
              Tracking status
            </dt>
            <dd className="mt-1 font-mono text-[14px] text-[var(--text)]">
              {trackedApp
                ? APPLICATION_STATUS_LABELS[trackedApp.status]
                : "Not tracked"}
            </dd>
          </div>
        </dl>

        <section className="flex flex-col gap-2">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            Role Overview
          </h2>
          <div className="flex flex-col gap-3">
            {paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className="prose-measure text-[16px] leading-relaxed text-[var(--text)]"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </section>

        {vacancy.eligibility && (
          <section className="flex flex-col gap-2">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              Eligibility
            </h2>
            <p className="prose-measure text-[16px] leading-relaxed text-[var(--text-muted)]">
              {vacancy.eligibility}
            </p>
          </section>
        )}

        <section className="flex flex-col gap-3 border-t border-[var(--border)] pt-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              Track Application
            </h2>
            <p className="text-[14px] text-[var(--text-muted)]">
              Saved privately to your UniDesk application tracker.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {trackedApp ? (
              <>
                <label
                  htmlFor="application-status-select"
                  className="text-[14px] font-medium text-[var(--text)]"
                >
                  Status
                </label>
                <select
                  id="application-status-select"
                  value={trackedApp.status}
                  onChange={(event) =>
                    void changeApplicationStatus(
                      trackedApp.id,
                      event.target.value as ApplicationStatusValue,
                    )
                  }
                  className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2 text-[16px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                >
                  {APPLICATION_STATUS_VALUES.map((status) => (
                    <option key={status} value={status}>
                      {APPLICATION_STATUS_LABELS[status]}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => void removeApplication(trackedApp.id)}
                >
                  Remove tracking
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="primary"
                onClick={() =>
                  void trackVacancyApplication(vacancy.id, "applied")
                }
              >
                Track application
              </Button>
            )}
          </div>
        </section>
      </Card>
    </div>
  );
}
