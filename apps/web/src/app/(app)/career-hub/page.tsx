"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { FormError } from "@unidesk/ui/FormError";
import {
  APPLICATION_STATUS_LABELS,
  useCareerState,
} from "@/components/app/CareerStateProvider";
import {
  DeadlineBadge,
  getCompanyInitials,
} from "@/components/app/VacancyBadges";
import { getDaysRemaining } from "@/lib/vacancies/dates";
import {
  APPLICATION_STATUS_VALUES,
  type ApplicationStatusValue,
} from "@unidesk/validation/applications";
import { VACANCY_TYPES } from "@unidesk/validation/vacancies";
import {
  CareerCompaniesTab,
  CareerPrepGuidesTab,
} from "@/components/app/CareerPrepAndCompanies";
import { PageHeroBanner } from "@/components/app/PageHeroBanner";

type SortOption = "deadline-asc" | "deadline-desc" | "newest";
type HubTab = "vacancies" | "applications" | "companies" | "guides";

export default function CareerHubPage() {
  const {
    vacancies,
    applications,
    isSaved,
    toggleSave,
    getApplicationForVacancy,
    addExternalApplication,
    changeApplicationStatus,
    saveApplicationNote,
    removeApplication,
  } = useCareerState();

  const [tab, setTab] = useState<HubTab>("vacancies");
  const [query, setQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedField, setSelectedField] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortOption>("deadline-asc");
  const [hideClosed, setHideClosed] = useState<boolean>(false);

  const [extTitle, setExtTitle] = useState("");
  const [extCompany, setExtCompany] = useState("");
  const [extUrl, setExtUrl] = useState("");
  const [extStatus, setExtStatus] = useState<ApplicationStatusValue>("applied");
  const [extNote, setExtNote] = useState("");
  const [extError, setExtError] = useState<string | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const availableFields = useMemo(
    () =>
      Array.from(
        new Set(
          vacancies
            .map((v) => v.field)
            .filter((field): field is string => Boolean(field)),
        ),
      ).sort(),
    [vacancies],
  );

  const filteredVacancies = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const filtered = vacancies.filter((vacancy) => {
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
        vacancy.location ?? "",
        vacancy.field ?? "",
        vacancy.type,
        vacancy.description,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(normalizedQuery);
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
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
  }, [vacancies, query, selectedType, selectedField, sortBy, hideClosed]);

  const handleExternalSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setExtError(null);
    const res = await addExternalApplication({
      externalTitle: extTitle,
      externalCompany: extCompany,
      externalUrl: extUrl,
      status: extStatus,
      note: extNote,
    });
    if (!res.ok) {
      setExtError(res.error);
      return;
    }
    setExtTitle("");
    setExtCompany("");
    setExtUrl("");
    setExtNote("");
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeroBanner
        image="/images/career-booth.jpg"
        kicker="Internships · industrial training · graduate roles"
        titlePrefix="Career"
        titleBold="Hub"
        subtitle="Roles from Sri Lankan companies, a tracker for every application, and interview preparation."
        actions={
          <button
            type="button"
            onClick={() => setTab("applications")}
            className="inline-flex h-[46px] items-center gap-2 rounded-full bg-[var(--accent-fill)] px-5 text-[13.5px] font-bold text-[var(--on-accent-fill)] transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span aria-hidden="true">+</span>
            <span>Track an application</span>
          </button>
        }
      />

      <div
        role="tablist"
        aria-label="Career Hub sections"
        className="flex flex-wrap items-center gap-2"
      >
        {(
          [
            ["vacancies", `Opportunities (${vacancies.length})`],
            ["applications", `My applications (${applications.length})`],
            ["companies", "Companies"],
            ["guides", "Prep guides"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`inline-flex h-[44px] cursor-pointer items-center gap-2 rounded-full px-5 text-[13.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
              tab === key
                ? "bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                : "bg-[var(--soft)] text-[var(--text)] hover:bg-[var(--surface-hover)]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "companies" ? (
        <CareerCompaniesTab
          vacancies={vacancies}
          onSelectCompany={(companyName) => {
            setQuery(companyName);
            setTab("vacancies");
          }}
        />
      ) : tab === "guides" ? (
        <CareerPrepGuidesTab />
      ) : tab === "vacancies" ? (
        <>
          {/* Inline v17 Filter Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[240px] max-w-[420px] flex-1">
              <div className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-[var(--text-muted)]">
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                  <circle cx="9" cy="9" r="5.8" stroke="currentColor" strokeWidth="1.6" />
                  <path d="m16.5 16.5-3-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </div>
              <input
                id="career-search"
                type="search"
                aria-label="Search vacancies"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search roles, companies or places"
                className="h-[46px] w-full rounded-full border border-[var(--line2)] bg-[var(--card2)] pr-4 pl-11 text-[14px] text-[var(--text)] placeholder:text-[var(--text-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              />
            </div>

            <select
              id="career-field-filter"
              aria-label="Filter by field"
              value={selectedField}
              onChange={(event) => setSelectedField(event.target.value)}
              className="h-[46px] rounded-full border border-[var(--line2)] bg-[var(--card2)] px-4 text-[13.5px] font-medium text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              <option value="all">All fields</option>
              {availableFields.map((field) => (
                <option key={field} value={field}>
                  {field}
                </option>
              ))}
            </select>

            <select
              id="career-sort"
              aria-label="Sort vacancies"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as SortOption)}
              className="h-[46px] rounded-full border border-[var(--line2)] bg-[var(--card2)] px-4 text-[13.5px] font-medium text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              <option value="deadline-asc">Closing soonest</option>
              <option value="deadline-desc">Closing latest</option>
              <option value="newest">Newest posted</option>
            </select>

            <label className="inline-flex h-[46px] cursor-pointer items-center gap-2 px-2 text-[13.5px] font-medium text-[var(--text)]">
              <input
                type="checkbox"
                checked={hideClosed}
                onChange={(event) => setHideClosed(event.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>Hide closed</span>
            </label>
          </div>

          {/* Type Filter Chips */}
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by opportunity type">
            <button
              type="button"
              onClick={() => setSelectedType("all")}
              className={`h-[36px] cursor-pointer rounded-full px-4 text-[13px] font-semibold transition-colors ${
                selectedType === "all"
                  ? "bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                  : "bg-[var(--soft)] text-[var(--text)] hover:bg-[var(--surface-hover)]"
              }`}
            >
              All types
            </button>
            {VACANCY_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className={`h-[36px] cursor-pointer rounded-full px-4 text-[13px] font-semibold transition-colors ${
                  selectedType === type
                    ? "bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                    : "bg-[var(--soft)] text-[var(--text)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          {filteredVacancies.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-3 rounded-[24px] border border-dashed border-[var(--line2)] bg-[var(--surface)]/50 px-6 py-14 text-center">
              <span
                aria-hidden="true"
                className="grid h-12 w-12 place-items-center rounded-full bg-[var(--soft)] text-[var(--text-muted)]"
              >
                <svg viewBox="0 0 20 20" fill="none" className="h-6 w-6">
                  <rect x="2.5" y="6" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3h3A1.5 1.5 0 0 1 13 4.5V6M2.5 10.5h15" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </span>
              <h2 className="text-[18px] font-semibold text-[var(--text)]">
                {vacancies.length === 0
                  ? "No opportunities posted yet"
                  : "No opportunities match your filters"}
              </h2>
              <p className="max-w-md text-[14px] text-[var(--text-muted)]">
                {vacancies.length === 0
                  ? "Verified administrators publish internships and graduate roles here. You can still track applications you made elsewhere."
                  : "Try clearing one of your filters or search terms to see more listings."}
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                {vacancies.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => setTab("applications")}
                    className="inline-flex h-[44px] items-center gap-2 rounded-full border border-[var(--line2)] bg-[var(--card2)] px-5 text-[13.5px] font-semibold text-[var(--text)] hover:bg-[var(--soft)]"
                  >
                    <span aria-hidden="true">+</span>
                    <span>Track an application</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setSelectedType("all");
                      setSelectedField("all");
                      setHideClosed(false);
                    }}
                    className="inline-flex h-[44px] items-center justify-center rounded-full border border-[var(--line2)] bg-[var(--card2)] px-5 text-[13.5px] font-semibold text-[var(--text)] hover:bg-[var(--soft)]"
                  >
                    Reset filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {filteredVacancies.map((vacancy) => {
                const saved = isSaved(vacancy.id);
                const trackedApp = getApplicationForVacancy(vacancy.id);

                return (
                  <Card
                    key={vacancy.id}
                    className="flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span
                          aria-hidden="true"
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--accent-bg)] font-mono text-[13px] font-bold text-[var(--accent-text)]"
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
                            {vacancy.company}
                            {vacancy.location ? ` · ${vacancy.location}` : ""}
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
                        onClick={() => void toggleSave(vacancy.id)}
                        className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border-[1.5px] px-3.5 text-[14px] font-bold cursor-pointer transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                          saved
                            ? "border-[var(--edge)] bg-[var(--mint-bg)] text-[var(--mint-ink)]"
                            : "border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {saved ? "Saved" : "Save"}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-0.5 text-[12px] font-bold text-[var(--text)]">
                        {vacancy.type}
                      </span>
                      {vacancy.field && (
                        <span className="rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3 py-0.5 text-[12px] font-medium text-[var(--text-muted)]">
                          {vacancy.field}
                        </span>
                      )}
                      {trackedApp && (
                        <span className="rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-bg)] px-3 py-0.5 font-mono text-[12px] font-bold text-[var(--accent-text)]">
                          {APPLICATION_STATUS_LABELS[trackedApp.status]}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
                      <DeadlineBadge deadline={vacancy.deadline} />
                      <Link
                        href={`/career-hub/${vacancy.id}`}
                        className="inline-flex min-h-[44px] items-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-4 py-2 text-[14px] font-bold text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
                      >
                        View details
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-4 p-6">
            <h2 className="text-[20px] font-semibold text-[var(--text)]">
              Track External Application
            </h2>
            <form
              onSubmit={handleExternalSubmit}
              className="flex flex-col gap-4"
            >
              <FormError message={extError} />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="ext-title" className="text-[14px] font-medium">
                    Role title
                  </label>
                  <input
                    id="ext-title"
                    required
                    value={extTitle}
                    onChange={(e) => setExtTitle(e.target.value)}
                    className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2 text-[16px]"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="ext-company"
                    className="text-[14px] font-medium"
                  >
                    Company
                  </label>
                  <input
                    id="ext-company"
                    required
                    value={extCompany}
                    onChange={(e) => setExtCompany(e.target.value)}
                    className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2 text-[16px]"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="ext-status"
                    className="text-[14px] font-medium"
                  >
                    Status
                  </label>
                  <select
                    id="ext-status"
                    value={extStatus}
                    onChange={(e) =>
                      setExtStatus(e.target.value as ApplicationStatusValue)
                    }
                    className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2 text-[16px]"
                  >
                    {APPLICATION_STATUS_VALUES.map((st) => (
                      <option key={st} value={st}>
                        {APPLICATION_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="ext-url" className="text-[14px] font-medium">
                    Link (optional)
                  </label>
                  <input
                    id="ext-url"
                    type="url"
                    value={extUrl}
                    onChange={(e) => setExtUrl(e.target.value)}
                    placeholder="https://"
                    className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2 text-[16px]"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="ext-note" className="text-[14px] font-medium">
                    Private note (optional)
                  </label>
                  <input
                    id="ext-note"
                    value={extNote}
                    onChange={(e) => setExtNote(e.target.value)}
                    placeholder="Contact person, documents sent…"
                    className="min-h-[44px] rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2 text-[16px]"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button type="submit" variant="primary">
                  Track Application
                </Button>
              </div>
            </form>
          </Card>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {applications.map((app) => {
              const title = app.vacancyTitle ?? app.externalTitle ?? "Role";
              const company =
                app.vacancyCompany ?? app.externalCompany ?? "Company";
              const currentNote = noteDrafts[app.id] ?? app.note ?? "";

              return (
                <Card key={app.id} className="flex flex-col gap-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-[18px] font-semibold text-[var(--text)]">
                        {title}
                      </h3>
                      <p className="truncate text-[14px] text-[var(--text-muted)]">
                        {company}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => void removeApplication(app.id)}
                    >
                      Delete
                    </Button>
                  </div>

                  <div className="flex items-center gap-3">
                    <label
                      htmlFor={`status-${app.id}`}
                      className="text-[14px] font-medium"
                    >
                      Status
                    </label>
                    <select
                      id={`status-${app.id}`}
                      value={app.status}
                      onChange={(e) =>
                        void changeApplicationStatus(
                          app.id,
                          e.target.value as ApplicationStatusValue,
                        )
                      }
                      className="min-h-[44px] flex-1 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2 text-[16px]"
                    >
                      {APPLICATION_STATUS_VALUES.map((st) => (
                        <option key={st} value={st}>
                          {APPLICATION_STATUS_LABELS[st]}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label
                      htmlFor={`note-${app.id}`}
                      className="text-[14px] font-medium"
                    >
                      Private notes
                    </label>
                    <div className="flex gap-2">
                      <input
                        id={`note-${app.id}`}
                        value={currentNote}
                        onChange={(e) =>
                          setNoteDrafts((prev) => ({
                            ...prev,
                            [app.id]: e.target.value,
                          }))
                        }
                        className="min-h-[44px] flex-1 rounded-[14px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2 text-[14px]"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() =>
                          void saveApplicationNote(app.id, currentNote)
                        }
                      >
                        Save Note
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
