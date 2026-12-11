"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { useCareerState } from "@/components/app/CareerStateProvider";
import {
  DeadlineBadge,
  getCompanyInitials,
} from "@/components/app/VacancyBadges";
import {
  MOCK_VACANCIES,
  MOCK_VACANCY_FIELDS,
  VACANCY_TYPES,
  getDaysRemaining,
} from "@/lib/mock/vacancies";

type SortOption = "deadline-asc" | "deadline-desc" | "newest";

export default function CareerHubPage() {
  const { isSaved, toggleSave, getApplicationStatus } = useCareerState();

  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedField, setSelectedField] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("deadline-asc");
  const [hideClosed, setHideClosed] = useState<boolean>(false);

  const filteredVacancies = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const filtered = MOCK_VACANCIES.filter((vacancy) => {
      if (selectedType !== "all" && vacancy.type !== selectedType) {
        return false;
      }
      if (selectedField !== "all" && vacancy.field !== selectedField) {
        return false;
      }
      if (hideClosed) {
        const days = getDaysRemaining(vacancy.deadline);
        if (days !== null && days < 0) {
          return false;
        }
      }
      if (!normalizedQuery) {
        return true;
      }

      const haystack = [
        vacancy.title,
        vacancy.company,
        vacancy.location,
        vacancy.field,
        vacancy.type,
        vacancy.description.join(" "),
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "newest") {
        return b.postedAt.localeCompare(a.postedAt);
      }

      const aDays = getDaysRemaining(a.deadline);
      const bDays = getDaysRemaining(b.deadline);

      if (sortBy === "deadline-asc") {
        const aScore = aDays === null ? Number.MAX_SAFE_INTEGER : aDays;
        const bScore = bDays === null ? Number.MAX_SAFE_INTEGER : bDays;
        return aScore - bScore;
      }

      const aScore = aDays === null ? -Number.MAX_SAFE_INTEGER : aDays;
      const bScore = bDays === null ? -Number.MAX_SAFE_INTEGER : bDays;
      return bScore - aScore;
    });
  }, [query, selectedType, selectedField, sortBy, hideClosed]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[var(--text)] sm:text-[32px]">
          Career Hub
        </h1>
        <p className="prose-measure text-[16px] text-[var(--text-muted)]">
          Browse verified internships, industrial training placements, and
          graduate roles across Sri Lanka.
        </p>
      </section>

      <Card className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="career-search"
              className="text-[14px] font-medium text-[var(--text)]"
            >
              Search vacancies
            </label>
            <input
              id="career-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Role, company, or location"
              className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-[16px] text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="career-type-filter"
              className="text-[14px] font-medium text-[var(--text)]"
            >
              Type
            </label>
            <select
              id="career-type-filter"
              value={selectedType}
              onChange={(event) => setSelectedType(event.target.value)}
              className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-[16px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              <option value="all">All types</option>
              {VACANCY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="career-field-filter"
              className="text-[14px] font-medium text-[var(--text)]"
            >
              Field
            </label>
            <select
              id="career-field-filter"
              value={selectedField}
              onChange={(event) => setSelectedField(event.target.value)}
              className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-[16px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              <option value="all">All fields</option>
              {MOCK_VACANCY_FIELDS.map((field) => (
                <option key={field} value={field}>
                  {field}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="career-sort"
              className="text-[14px] font-medium text-[var(--text)]"
            >
              Sort by
            </label>
            <select
              id="career-sort"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
              className="min-h-[44px] w-full rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-[16px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              <option value="deadline-asc">Closing date (soonest)</option>
              <option value="deadline-desc">Closing date (latest)</option>
              <option value="newest">Newest posted</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[14px] text-[var(--text)]">
            <input
              type="checkbox"
              checked={hideClosed}
              onChange={(event) => setHideClosed(event.target.checked)}
              className="h-5 w-5 accent-[var(--accent)]"
            />
            <span>Hide closed vacancies</span>
          </label>

          <p className="font-mono text-[14px] text-[var(--text-muted)]">
            {filteredVacancies.length}{" "}
            {filteredVacancies.length === 1 ? "vacancy" : "vacancies"}
          </p>
        </div>
      </Card>

      {filteredVacancies.length === 0 ? (
        <Card className="flex flex-col items-start gap-3 p-8">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            No matching vacancies
          </h2>
          <p className="text-[16px] text-[var(--text-muted)]">
            Try clearing your search query or switching the type and field
            filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setSelectedType("all");
              setSelectedField("all");
              setHideClosed(false);
            }}
            className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-[14px] font-medium text-[var(--text)] cursor-pointer hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            Reset filters
          </button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filteredVacancies.map((vacancy) => {
            const saved = isSaved(vacancy.id);
            const trackedStatus = getApplicationStatus(vacancy.id);

            return (
              <Card
                key={vacancy.id}
                className="flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] font-mono text-[13px] font-semibold text-[var(--text)]"
                    >
                      {getCompanyInitials(vacancy.company)}
                    </span>
                    <div className="min-w-0">
                      <h2 className="text-[18px] font-semibold leading-snug text-[var(--text)]">
                        <Link
                          href={`/career-hub/${vacancy.id}`}
                          className="text-[var(--text)] no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                        >
                          {vacancy.title}
                        </Link>
                      </h2>
                      <p className="mt-0.5 text-[14px] text-[var(--text-muted)]">
                        {vacancy.company} · {vacancy.location}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-pressed={saved}
                    aria-label={
                      saved
                        ? `Saved: ${vacancy.title}`
                        : `Save ${vacancy.title}`
                    }
                    onClick={() => toggleSave(vacancy.id)}
                    className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-[8px] border px-3 text-[14px] font-medium cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                      saved
                        ? "border-[var(--accent)] bg-[var(--surface-2)] text-[var(--text)]"
                        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    {saved ? "Saved" : "Save"}
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-[999px] border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--text)]">
                    {vacancy.type}
                  </span>
                  <span className="rounded-[999px] border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[12px] font-medium text-[var(--text-muted)]">
                    {vacancy.field}
                  </span>
                  {trackedStatus && (
                    <span className="rounded-[999px] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-[12px] text-[var(--text)]">
                      {trackedStatus}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
                  <DeadlineBadge deadline={vacancy.deadline} />
                  <Link
                    href={`/career-hub/${vacancy.id}`}
                    className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-[14px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                  >
                    View details
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
