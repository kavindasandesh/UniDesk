"use client";

import { use } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useCareerState } from "@/components/app/CareerStateProvider";
import {
  DeadlineBadge,
  getCompanyInitials,
} from "@/components/app/VacancyBadges";
import {
  APPLICATION_STATUSES,
  getVacancyById,
  type ApplicationStatus,
} from "@/lib/mock/vacancies";

export default function VacancyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const vacancy = getVacancyById(id);

  if (!vacancy) {
    notFound();
  }

  const {
    isSaved,
    toggleSave,
    getApplicationStatus,
    trackApplication,
    untrackApplication,
  } = useCareerState();

  const saved = isSaved(vacancy.id);
  const trackedStatus = getApplicationStatus(vacancy.id);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link
          href="/career-hub"
          className="inline-flex min-h-[44px] items-center rounded-[8px] px-2 text-[14px] font-medium text-[var(--text)] underline underline-offset-4 hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
        >
          ← Back to Career Hub
        </Link>
      </div>

      <Card className="flex flex-col gap-6 p-6 sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] font-mono text-[16px] font-semibold text-[var(--text)]"
            >
              {getCompanyInitials(vacancy.company)}
            </span>

            <div className="flex flex-col gap-1">
              <h1 className="text-[24px] font-bold leading-tight text-[var(--text)] sm:text-[32px]">
                {vacancy.title}
              </h1>
              <p className="text-[16px] text-[var(--text-muted)]">
                {vacancy.company} · {vacancy.location}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-[999px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-[12px] font-medium text-[var(--text)]">
                  {vacancy.type}
                </span>
                <span className="rounded-[999px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-[12px] font-medium text-[var(--text-muted)]">
                  {vacancy.field}
                </span>
                <DeadlineBadge deadline={vacancy.deadline} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="secondary"
              aria-pressed={saved}
              onClick={() => toggleSave(vacancy.id)}
            >
              {saved ? "Saved" : "Save"}
            </Button>

            <a
              href={vacancy.applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-[8px] bg-[var(--accent)] px-5 py-2.5 text-[16px] font-semibold text-[var(--on-accent)] no-underline transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              Apply on official site
            </a>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-4 rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] p-4 sm:grid-cols-3">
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
              {vacancy.postedAt}
            </dd>
          </div>
          <div>
            <dt className="text-[12px] font-medium text-[var(--text-muted)]">
              Tracking status
            </dt>
            <dd className="mt-1 font-mono text-[14px] text-[var(--text)]">
              {trackedStatus ?? "Not tracked"}
            </dd>
          </div>
        </dl>

        <section className="flex flex-col gap-2">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            Role overview
          </h2>
          <div className="flex flex-col gap-3">
            {vacancy.description.map((paragraph, index) => (
              <p
                key={index}
                className="prose-measure text-[16px] leading-relaxed text-[var(--text)]"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            Eligibility
          </h2>
          <p className="prose-measure text-[16px] leading-relaxed text-[var(--text-muted)]">
            {vacancy.eligibility}
          </p>
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            About {vacancy.company}
          </h2>
          <p className="prose-measure text-[16px] leading-relaxed text-[var(--text-muted)]">
            {vacancy.companyAbout}
          </p>
        </section>

        <section className="flex flex-col gap-3 border-t border-[var(--border)] pt-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              Track application
            </h2>
            <p className="text-[14px] text-[var(--text-muted)]">
              Local workspace state only for Step 2. Saved to your private
              tracker in Step 3d.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {trackedStatus ? (
              <>
                <label
                  htmlFor="application-status-select"
                  className="text-[14px] font-medium text-[var(--text)]"
                >
                  Status
                </label>
                <select
                  id="application-status-select"
                  value={trackedStatus}
                  onChange={(event) =>
                    trackApplication(
                      vacancy.id,
                      event.target.value as ApplicationStatus,
                    )
                  }
                  className="min-h-[44px] rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-[16px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                >
                  {APPLICATION_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => untrackApplication(vacancy.id)}
                >
                  Remove tracking
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="primary"
                onClick={() => trackApplication(vacancy.id, "Applied")}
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
