"use client";

import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { useCareerState } from "@/components/app/CareerStateProvider";
import {
  DeadlineBadge,
  getCompanyInitials,
} from "@/components/app/VacancyBadges";
import {
  APPLICATION_STATUSES,
  MOCK_VACANCIES,
  getDaysRemaining,
} from "@/lib/mock/vacancies";

export default function DashboardPage() {
  const { savedCount, trackedCount, summaryCounts, savedIds } =
    useCareerState();

  const openVacancies = MOCK_VACANCIES.filter((vacancy) => {
    const days = getDaysRemaining(vacancy.deadline);
    return days === null || days >= 0;
  });

  const upcomingDeadlines = [...openVacancies]
    .filter((vacancy) => vacancy.deadline !== null)
    .sort((a, b) => (a.deadline ?? "").localeCompare(b.deadline ?? ""))
    .slice(0, 5);

  const closingThisWeekCount = upcomingDeadlines.filter((vacancy) => {
    const days = getDaysRemaining(vacancy.deadline);
    return days !== null && days <= 7;
  }).length;

  const progressRatio = Math.min(100, Math.round((trackedCount / 6) * 100));

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="font-mono text-[12px] text-[var(--text-muted)]">
            Engineering · EN121385
          </p>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[var(--text)] sm:text-[32px]">
            Welcome back, Kavinda
          </h1>
          <p className="prose-measure text-[16px] text-[var(--text-muted)]">
            Stay ahead of industrial training, internship, and graduate closing
            dates across Sri Lanka.
          </p>
        </div>

        <Link
          href="/career-hub"
          className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[8px] bg-[var(--accent)] px-5 py-2.5 text-[16px] font-semibold text-[var(--on-accent)] no-underline transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
        >
          Browse Career Hub
        </Link>
      </section>

      <section
        aria-label="Career summary"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <Card className="flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-[var(--text)]">
              Saved vacancies
            </h2>
            <span className="rounded-[999px] border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[12px] text-[var(--text-muted)]">
              {openVacancies.length} open
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span
              data-testid="dashboard-saved-count"
              className="font-mono text-[36px] font-bold leading-none text-[var(--text)]"
            >
              {savedCount}
            </span>
            <span className="text-[14px] text-[var(--text-muted)]">
              {savedCount === 1 ? "role saved" : "roles saved"}
            </span>
          </div>

          <Link
            href="/career-hub"
            className="inline-flex min-h-[44px] items-center text-[14px] font-medium text-[var(--text)] underline underline-offset-4 hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            View saved in Career Hub
          </Link>
        </Card>

        <Card className="flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-[var(--text)]">
              Application summary
            </h2>
            <span className="rounded-[999px] border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 font-mono text-[12px] text-[var(--text)]">
              {trackedCount} tracked
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Tracking progress"
            aria-valuenow={progressRatio}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full overflow-hidden rounded-[999px] bg-[var(--surface-2)]"
          >
            <div
              className="h-full rounded-[999px] bg-[var(--accent)] transition-[width] duration-200"
              style={{ width: `${progressRatio}%` }}
            />
          </div>

          <dl className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {APPLICATION_STATUSES.map((status) => (
              <div
                key={status}
                className="rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-2 py-2 text-center"
              >
                <dt className="text-[12px] text-[var(--text-muted)]">
                  {status}
                </dt>
                <dd className="mt-0.5 font-mono text-[16px] font-semibold text-[var(--text)]">
                  {summaryCounts[status]}
                </dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-[var(--text)]">
              Closing this week
            </h2>
            <span className="rounded-[999px] border border-[rgba(255,184,77,0.4)] bg-[rgba(255,184,77,0.12)] px-2.5 py-0.5 font-mono text-[12px] text-[var(--warning)]">
              {closingThisWeekCount} urgent
            </span>
          </div>

          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[36px] font-bold leading-none text-[var(--text)]">
              {closingThisWeekCount}
            </span>
            <span className="text-[14px] text-[var(--text-muted)]">
              within 7 days
            </span>
          </div>

          <p className="text-[14px] text-[var(--text-muted)]">
            Review requirements early so you have time for transcripts and
            referees.
          </p>
        </Card>
      </section>

      <section aria-labelledby="upcoming-deadlines-heading">
        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="upcoming-deadlines-heading"
                className="text-[18px] font-semibold text-[var(--text)]"
              >
                Upcoming deadlines
              </h2>
              <p className="text-[14px] text-[var(--text-muted)]">
                Sorted by nearest closing date from mock Career Hub listings.
              </p>
            </div>
            <Link
              href="/career-hub"
              className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-[14px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              All vacancies
            </Link>
          </div>

          <ul className="flex flex-col divide-y divide-[var(--border)]">
            {upcomingDeadlines.map((vacancy) => {
              const saved = savedIds.includes(vacancy.id);
              return (
                <li
                  key={vacancy.id}
                  className="flex flex-col gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] font-mono text-[12px] font-semibold text-[var(--text)]"
                    >
                      {getCompanyInitials(vacancy.company)}
                    </span>
                    <div className="min-w-0">
                      <Link
                        href={`/career-hub/${vacancy.id}`}
                        className="block truncate text-[16px] font-semibold text-[var(--text)] no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                      >
                        {vacancy.title}
                      </Link>
                      <p className="truncate text-[14px] text-[var(--text-muted)]">
                        {vacancy.company} · {vacancy.type}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    {saved && (
                      <span className="rounded-[999px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[12px] text-[var(--text)]">
                        Saved
                      </span>
                    )}
                    <DeadlineBadge deadline={vacancy.deadline} />
                    <Link
                      href={`/career-hub/${vacancy.id}`}
                      className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-[14px] font-medium text-[var(--text)] underline underline-offset-4 hover:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                    >
                      Open
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </section>
    </div>
  );
}
