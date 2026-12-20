"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@unidesk/ui/Button";
import { Card } from "@unidesk/ui/Card";
import { FormError } from "@unidesk/ui/FormError";
import {
  APPLICATION_STATUS_LABELS,
  useCareerState,
  type UserIdentityRole,
} from "@/components/app/CareerStateProvider";
import { useWorkspaceUx } from "@/components/app/WorkspaceUxProvider";
import {
  DeadlineBadge,
  getCompanyInitials,
} from "@/components/app/VacancyBadges";
import { getDaysRemaining } from "@/lib/vacancies/dates";
import { APPLICATION_STATUS_VALUES } from "@unidesk/validation/applications";

const ROLE_OPTIONS: readonly UserIdentityRole[] = [
  "A student",
  "A lecturer",
  "A mentor or alumni",
];

const UNIVERSITIES: readonly string[] = [
  "University of Moratuwa",
  "University of Colombo",
  "University of Peradeniya",
  "University of Sri Jayewardenepura",
  "University of Kelaniya",
  "University of Ruhuna",
  "University of Jaffna",
  "Sabaragamuwa University of Sri Lanka",
  "Wayamba University of Sri Lanka",
  "Rajarata University of Sri Lanka",
  "Eastern University, Sri Lanka",
  "South Eastern University of Sri Lanka",
  "Uva Wellassa University",
  "Open University of Sri Lanka",
  "SLIIT",
  "NSBM Green University",
  "Informatics Institute of Technology (IIT)",
  "General Sir John Kotelawala Defence University (KDU)",
  "Other university or institute",
];

const FACULTIES: readonly string[] = [
  "Engineering",
  "Computing & IT",
  "Science",
  "Applied Sciences",
  "Medicine & Allied Health",
  "Management & Finance",
  "Architecture",
  "Law",
  "Arts & Humanities",
  "Other",
];

const ACADEMIC_YEARS: readonly string[] = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
  "5th Year / Final Year",
  "Graduate / Alumni",
  "Not applicable",
];

const DASH_TABS = [
  { id: "overview", label: "Overview", href: "/dashboard" },
  { id: "internships", label: "Internships", href: "/career-hub" },
  { id: "projects", label: "Projects", href: "/projects" },
  { id: "marketplace", label: "Marketplace", href: "/resources" },
  { id: "tools", label: "Uni tools", href: "/studio" },
  { id: "campus", label: "Campus", href: "/events" },
  { id: "chess", label: "Chess", href: "/play" },
] as const;

export default function DashboardPage() {
  const router = useRouter();
  const {
    vacancies,
    savedCount,
    trackedCount,
    summaryCounts,
    savedIds,
    studentName,
    userRole,
    profileSetup,
    saveProfileSetup,
  } = useCareerState();
  const { openCreateModal } = useWorkspaceUx();

  const [role, setRole] = useState<UserIdentityRole>(profileSetup.role);
  const [university, setUniversity] = useState(profileSetup.university);
  const [country, setCountry] = useState(profileSetup.country);
  const [faculty, setFaculty] = useState(profileSetup.faculty);
  const [academicYear, setAcademicYear] = useState(profileSetup.academicYear);
  const [setupError, setSetupError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [weeksSpan, setWeeksSpan] = useState<4 | 8 | 12>(8);

  const firstName = useMemo(() => {
    const part = studentName.trim().split(/\s+/)[0];
    return part || "Student";
  }, [studentName]);

  const greetingPart = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return "morning";
    if (h < 17) return "afternoon";
    return "evening";
  }, []);

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!university || !faculty || !academicYear) {
      setSetupError(
        "Please select your university, faculty/school and academic year.",
      );
      return;
    }
    setSetupError(null);
    setSavingProfile(true);
    try {
      const res = await saveProfileSetup({
        role,
        university,
        country: country.trim() || "Sri Lanka",
        faculty,
        academicYear,
      });
      if (!res.ok) {
        setSetupError(res.error);
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const openVacancies = vacancies.filter((vacancy) => {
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
  const filledCareerBlocks = Math.min(10, Math.max(0, savedCount));
  const filledTrackBlocks = Math.min(10, Math.round(progressRatio / 10));

  const slides = useMemo(
    () => [
      {
        id: "career",
        tag: "Career hub",
        title: "Find your internship or industrial training place",
        text: "Browse roles, track every application from saved to offer, and prepare for interviews.",
        cta: "Open career hub",
        href: "/career-hub",
        image: "/images/career-booth.jpg",
        tint: "#23243A",
      },
      {
        id: "projects",
        tag: "Project manager",
        title: "Plan group and final-year projects together",
        text: "Split Kanban tasks, manage team budgets, hit milestones, and invite your supervising lecturer.",
        cta: "Open projects",
        href: "/projects",
        image: "/images/library.jpg",
        tint: "#1C252B",
      },
      {
        id: "events",
        tag: "Uni events",
        title: "Workshops, hackathons and talks across Sri Lanka",
        text: "Book campus tickets with instant check-in codes or host your own faculty club event.",
        cta: "Browse events",
        href: "/events",
        image: "/images/lecture-qa.jpg",
        tint: "#2E231D",
      },
      {
        id: "resources",
        tag: "Resource marketplace",
        title: "Borrow lab gear or share lecture notes & past papers",
        text: "Arduino boards, sensors, calculators, and faculty study material from students near you.",
        cta: "Open marketplace",
        href: "/resources",
        image: "/images/lab-coats.jpg",
        tint: "#1B2A20",
      },
    ],
    [],
  );

  useEffect(() => {
    if (slides.length <= 1 || paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [slides.length, paused]);

  const weeklyBars = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const monday = new Date(today);
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));

    const buckets = Array.from({ length: weeksSpan }, (_, i) => {
      const start = new Date(monday);
      start.setDate(start.getDate() + i * 7);
      const end = new Date(start);
      end.setDate(end.getDate() + 7);

      const count = vacancies.filter((v) => {
        if (!v.deadline) return false;
        const d = new Date(`${v.deadline}T12:00:00`);
        return d >= start && d < end;
      }).length;

      return {
        label: start.toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
        }),
        count,
      };
    });

    const maxCount = Math.max(1, ...buckets.map((b) => b.count));
    return { buckets, maxCount };
  }, [vacancies, weeksSpan]);

  const activeSlide = slides[slideIdx % slides.length]!;

  return (
    <div className="flex flex-col gap-5">
      {/* Greeting Row (v17 Studio) */}
      <section className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div>
          <h1 className="text-[32px] font-normal leading-[1.06] tracking-[-0.04em] text-[var(--text)] sm:text-[44px]">
            Good{" "}
            <strong className="font-bold">
              {greetingPart}, {firstName}
            </strong>
          </h1>
          {profileSetup.completed && (
            <p className="mt-1 font-mono text-[12px] text-[var(--text-muted)]">
              {profileSetup.faculty} · {profileSetup.university}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/account"
            className="inline-flex h-[46px] items-center gap-2 rounded-full border-[1.5px] border-[var(--text)] bg-[var(--card2)] px-5 text-[13.5px] font-medium text-[var(--text)] no-underline transition-colors hover:bg-[var(--accent-fill)] hover:text-[var(--on-accent-fill)] hover:border-[var(--accent-fill)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
              <path d="M4 6h12M4 14h12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <circle cx="8" cy="6" r="2" fill="currentColor" />
              <circle cx="13" cy="14" r="2" fill="currentColor" />
            </svg>
            <span>Settings</span>
          </Link>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex h-[46px] items-center gap-2 rounded-full border border-[var(--line2)] bg-[var(--soft)] px-5 text-[13.5px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--accent-fill)] hover:text-[var(--on-accent-fill)] hover:border-[var(--accent-fill)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            <span aria-hidden="true">+</span>
            <span>Create new</span>
          </button>
        </div>
      </section>

      {/* Quick-Jump Category Pills (v17 Studio .ptabs) */}
      <nav
        aria-label="Workspace quick jump"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {DASH_TABS.map((t) => {
          const isOverview = t.id === "overview";
          return (
            <Link
              key={t.id}
              href={t.href}
              aria-current={isOverview ? "page" : undefined}
              className={`inline-flex h-[44px] shrink-0 items-center rounded-full px-5 text-[13.5px] font-semibold no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                isOverview
                  ? "bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                  : "bg-[var(--soft)] text-[var(--text)] hover:bg-[var(--surface-hover)]"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

      {/* Full-Bleed Photo Hero Spotlight Carousel (v17 Studio .hs.hasbg) */}
      <section
        aria-roledescription="carousel"
        aria-label="Workspace highlights"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="relative min-h-[290px] overflow-hidden rounded-[30px] text-white"
        style={{ backgroundColor: activeSlide.tint }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={activeSlide.image}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center sm:object-right"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: `linear-gradient(90deg, ${activeSlide.tint} 0%, ${activeSlide.tint} 34%, color-mix(in srgb, ${activeSlide.tint} 82%, transparent) 52%, color-mix(in srgb, ${activeSlide.tint} 22%, transparent) 78%, color-mix(in srgb, ${activeSlide.tint} 6%, transparent) 100%)`,
          }}
        />

        <div className="relative z-10 flex min-h-[290px] max-w-[600px] flex-col items-start justify-center gap-3 p-7 pb-16 sm:p-9 sm:pb-16">
          <span className="inline-flex h-[32px] items-center gap-2 rounded-full bg-white/15 px-3.5 text-[12.5px] font-semibold text-white backdrop-blur-md">
            {activeSlide.tag}
          </span>
          <h2 className="text-[28px] font-semibold leading-[1.08] tracking-[-0.035em] text-white sm:text-[40px]">
            {activeSlide.title}
          </h2>
          <p className="max-w-[480px] text-[14.5px] leading-relaxed text-[#D0D1D8]">
            {activeSlide.text}
          </p>
          <button
            type="button"
            onClick={() => router.push(activeSlide.href)}
            className="mt-1 inline-flex h-[48px] items-center gap-2 rounded-full bg-white px-6 text-[14px] font-bold text-[#111113] shadow-lg transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span>{activeSlide.cta}</span>
            <span aria-hidden="true">&gt;</span>
          </button>
        </div>

        {/* Carousel Navigation Overlay */}
        <div className="absolute right-6 bottom-5 left-7 z-20 flex items-center justify-between sm:left-9">
          <div className="flex items-center gap-1">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className="inline-flex min-h-[28px] min-w-[28px] items-center justify-center focus-visible:outline-2 focus-visible:outline-white"
              >
                <span
                  className={`block h-2 rounded-full transition-all ${
                    idx === slideIdx ? "w-7 bg-white" : "w-2 bg-white/35"
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="mr-1 font-mono text-[12px] text-white/75">
              {slideIdx + 1}/{slides.length}
            </span>
            <button
              type="button"
              aria-label="Previous highlight"
              onClick={() =>
                setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)
              }
              className="grid h-[38px] w-[38px] place-items-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition-colors hover:bg-black/55"
            >
              &lt;
            </button>
            <button
              type="button"
              aria-label="Next highlight"
              onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
              className="grid h-[38px] w-[38px] place-items-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition-colors hover:bg-black/55"
            >
              &gt;
            </button>
          </div>
        </div>
      </section>

      {/* First-time Profile Setup (students only) */}
      {userRole === "student" && !profileSetup.completed && (
        <section aria-labelledby="profile-setup-heading">
          <Card className="flex flex-col gap-5 p-6">
            <div className="flex flex-col gap-1">
              <span className="w-fit rounded-full bg-[var(--accent-bg)] px-3 py-0.5 font-mono text-[12px] font-bold text-[var(--accent-text)]">
                First time
              </span>
              <h2
                id="profile-setup-heading"
                className="mt-1 text-[20px] font-bold text-[var(--text)]"
              >
                Before Getting Started.. Set Up Your Profile
              </h2>
            </div>

            <form
              noValidate
              onSubmit={handleProfileSubmit}
              className="flex flex-col gap-4"
            >
              <FormError message={setupError} />

              <div className="flex flex-col gap-2">
                <span
                  id="iam-label"
                  className="text-[14px] font-semibold text-[var(--text)]"
                >
                  I am
                </span>
                <div
                  role="radiogroup"
                  aria-labelledby="iam-label"
                  className="inline-flex w-fit flex-wrap gap-1.5 rounded-full bg-[var(--soft)] p-1.5"
                >
                  {ROLE_OPTIONS.map((option) => {
                    const selected = role === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setRole(option)}
                        className={`min-h-[40px] cursor-pointer rounded-full px-4 py-1.5 text-[13.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                          selected
                            ? "bg-[var(--accent-fill)] text-[var(--on-accent-fill)]"
                            : "text-[var(--text-muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {option}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="setup-university"
                    className="text-[13.5px] font-semibold text-[var(--text)]"
                  >
                    University
                  </label>
                  <select
                    id="setup-university"
                    value={university}
                    onChange={(event) => setUniversity(event.target.value)}
                    className="min-h-[44px] w-full rounded-[14px] border border-[var(--line2)] bg-[var(--card2)] px-3.5 py-2.5 text-[15px] text-[var(--text)]"
                  >
                    <option value="">Choose your university or institute</option>
                    {UNIVERSITIES.map((uni) => (
                      <option key={uni} value={uni}>
                        {uni}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="setup-country"
                    className="text-[13.5px] font-semibold text-[var(--text)]"
                  >
                    Country
                  </label>
                  <input
                    id="setup-country"
                    type="text"
                    value={country}
                    onChange={(event) => setCountry(event.target.value)}
                    className="min-h-[44px] w-full rounded-[14px] border border-[var(--line2)] bg-[var(--card2)] px-3.5 py-2.5 text-[15px] text-[var(--text)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="setup-faculty"
                    className="text-[13.5px] font-semibold text-[var(--text)]"
                  >
                    Faculty / School
                  </label>
                  <select
                    id="setup-faculty"
                    value={faculty}
                    onChange={(event) => setFaculty(event.target.value)}
                    className="min-h-[44px] w-full rounded-[14px] border border-[var(--line2)] bg-[var(--card2)] px-3.5 py-2.5 text-[15px] text-[var(--text)]"
                  >
                    <option value="">Choose your faculty</option>
                    {FACULTIES.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="setup-academic-year"
                    className="text-[13.5px] font-semibold text-[var(--text)]"
                  >
                    Academic Year
                  </label>
                  <select
                    id="setup-academic-year"
                    value={academicYear}
                    onChange={(event) => setAcademicYear(event.target.value)}
                    className="min-h-[44px] w-full rounded-[14px] border border-[var(--line2)] bg-[var(--card2)] px-3.5 py-2.5 text-[15px] text-[var(--text)]"
                  >
                    <option value="">Select</option>
                    {ACADEMIC_YEARS.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit" variant="primary" loading={savingProfile}>
                  Save Profile
                </Button>
              </div>
            </form>
          </Card>
        </section>
      )}

      {/* Main Features 3-Column Bento (v17 Studio .feat3) */}
      <section aria-labelledby="main-features-heading" className="space-y-3">
        <h2
          id="main-features-heading"
          className="px-0.5 text-[20px] font-semibold tracking-[-0.02em] text-[var(--text)]"
        >
          Main features
        </h2>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {/* Card 1: Internships (.f-lav) */}
          <Link
            href="/career-hub"
            className="flex min-h-[232px] flex-col gap-3.5 rounded-[24px] p-5 text-[var(--text)] no-underline transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            style={{ backgroundColor: "var(--lav)" }}
          >
            <div className="flex items-center gap-3">
              <span className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full bg-[var(--card2)] text-[var(--text)]">
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                  <rect x="2.5" y="6" width="15" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
                  <path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3h3A1.5 1.5 0 0 1 13 4.5V6M2.5 10.5h15" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </span>
              <h3 className="flex-1 truncate text-[19px] font-semibold tracking-[-0.02em]">
                Internships
              </h3>
              <span className="rounded-full bg-[var(--accent-fill)] px-3 py-1 font-mono text-[11.5px] font-bold text-[var(--on-accent-fill)]">
                {openVacancies.length} open
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span
                data-testid="dashboard-saved-count"
                className="font-mono text-[48px] font-semibold leading-none tracking-[-0.04em]"
              >
                {savedCount}
              </span>
              <span className="text-[13px] text-[var(--text-muted)]">
                {savedCount === 1 ? "role saved" : "roles saved"}
              </span>
            </div>

            <div aria-hidden="true" className="grid grid-cols-10 gap-1.5">
              {Array.from({ length: 10 }, (_, i) => (
                <span
                  key={i}
                  className="h-9 rounded-[11px]"
                  style={
                    i < filledCareerBlocks
                      ? { backgroundColor: "var(--lavb)" }
                      : { border: "1.5px dashed var(--line2)" }
                  }
                />
              ))}
            </div>

            <div className="mt-auto flex items-center justify-between gap-2 text-[12.5px] text-[var(--text-muted)]">
              <span className="truncate">
                {closingThisWeekCount} closing within 7 days
              </span>
              <span className="shrink-0 font-semibold text-[var(--text)]">
                Open &gt;
              </span>
            </div>
          </Link>

          {/* Card 2: Project Manager & Application Tracker (.f-sky) */}
          <Link
            href="/projects"
            className="flex min-h-[232px] flex-col gap-3.5 rounded-[24px] p-5 text-[var(--text)] no-underline transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            style={{ backgroundColor: "var(--sky)" }}
          >
            <div className="flex items-center gap-3">
              <span className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full bg-[var(--card2)] text-[var(--text)]">
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                  <path
                    d="M2.5 5.5A1.5 1.5 0 0 1 4 4h4l1.8 2H16a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <h3 className="flex-1 truncate text-[19px] font-semibold tracking-[-0.02em]">
                Project manager
              </h3>
              <span className="rounded-full bg-[var(--card2)] px-3 py-1 font-mono text-[11.5px] font-bold text-[var(--text)]">
                {progressRatio}% tracked
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="font-mono text-[48px] font-semibold leading-none tracking-[-0.04em]">
                {trackedCount}
              </span>
              <span className="text-[13px] text-[var(--text-muted)]">
                applications tracked
              </span>
            </div>

            <div aria-hidden="true" className="grid grid-cols-10 gap-1.5">
              {Array.from({ length: 10 }, (_, i) => (
                <span
                  key={i}
                  className="h-9 rounded-[11px]"
                  style={
                    i < filledTrackBlocks
                      ? { backgroundColor: "var(--skyb)" }
                      : { border: "1.5px dashed var(--line2)" }
                  }
                />
              ))}
            </div>

            <div className="mt-auto flex items-center justify-between gap-2 text-[12.5px] text-[var(--text-muted)]">
              <span className="truncate">
                {APPLICATION_STATUS_VALUES.map(
                  (s) => `${summaryCounts[s]} ${APPLICATION_STATUS_LABELS[s].toLowerCase()}`,
                )
                  .slice(0, 3)
                  .join(" · ")}
              </span>
              <span className="shrink-0 font-semibold text-[var(--text)]">
                Open &gt;
              </span>
            </div>
          </Link>

          {/* Card 3: Resource Marketplace (.f-dark) */}
          <div className="flex min-h-[232px] flex-col gap-3.5 rounded-[24px] border border-white/10 bg-gradient-to-br from-[#26262C] to-[#16161A] p-5 text-white md:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[22px] font-semibold leading-tight tracking-[-0.02em] text-white">
                Resource marketplace
              </h3>
              <span className="grid h-[46px] w-[46px] shrink-0 -rotate-6 place-items-center rounded-[16px] text-[#141414]" style={{ background: "linear-gradient(140deg, #A6ACF2, #F4B7CC)" }}>
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-5 w-5">
                  <path d="M10 2.5 3 6.2v7.6l7 3.7 7-3.7V6.2l-7-3.7Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
                  <path d="M3 6.2 10 10l7-3.8M10 10v7.5" stroke="currentColor" strokeWidth="1.7" />
                </svg>
              </span>
            </div>

            <p className="text-[13.5px] leading-relaxed text-[#B4B5BD]">
              Borrow lab gear, Arduino/ESP32 kits, calculators, or share lecture notes and past papers across faculties.
            </p>

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
              <Link
                href="/resources"
                className="inline-flex h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-white px-5 text-[13.5px] font-bold text-[#111113] no-underline transition-opacity hover:opacity-90"
              >
                <span>Open marketplace</span>
                <span aria-hidden="true">&gt;</span>
              </Link>
              <Link
                href="/events"
                className="inline-flex h-[44px] items-center justify-center rounded-full bg-white/10 px-4 text-[13.5px] font-medium text-white no-underline hover:bg-white/20"
              >
                Events
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: Weekly Deadlines Chart + Uni Tools Grid (v17 Studio .row2) */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[1.55fr_1fr]">
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]">
                Deadlines Ahead
              </h2>
              <p className="text-[13px] text-[var(--text-muted)]">
                Weekly closing count across upcoming opportunities
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setWeeksSpan((prev) => (prev === 8 ? 12 : prev === 12 ? 4 : 8))
              }
              className="inline-flex h-[34px] items-center gap-1 rounded-full border border-[var(--line2)] bg-[var(--card2)] px-3.5 font-mono text-[12.5px] font-semibold text-[var(--text)] hover:bg-[var(--soft)]"
            >
              {weeksSpan} weeks ▾
            </button>
          </div>

          <div
            className="grid items-end gap-2.5 pt-2"
            style={{
              gridTemplateColumns: `repeat(${weeklyBars.buckets.length}, minmax(0, 1fr))`,
              height: "200px",
            }}
          >
            {weeklyBars.buckets.map((b) => {
              const heightPct = Math.round((b.count / weeklyBars.maxCount) * 100);
              return (
                <div
                  key={b.label}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <div className="ud-hatch relative flex w-full max-w-[46px] flex-1 items-end overflow-hidden rounded-[13px] p-0.5">
                    {b.count > 0 && (
                      <div
                        style={{ height: `${Math.max(18, heightPct)}%`, backgroundColor: "var(--skyb)" }}
                        className="flex w-full items-center justify-center rounded-[11px] font-mono text-[11px] font-bold text-[#141414]"
                      >
                        {b.count}
                      </div>
                    )}
                  </div>
                  <span className="truncate font-mono text-[10.5px] text-[var(--text-muted)]">
                    {b.label}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]">
            Uni Tools
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              {
                href: "/studio?tool=scan",
                title: "Scan to PDF",
                sub: "Camera & PDF Studio",
                bg: "var(--pink)",
                icon: "⌑",
              },
              {
                href: "/gpa",
                title: "GPA Tracker",
                sub: "UGC 4.0 & 4.2 scales",
                bg: "var(--sky)",
                icon: "∑",
              },
              {
                href: "/links",
                title: "Saved Links",
                sub: "Papers, videos & sites",
                bg: "var(--lav)",
                icon: "⌘",
              },
              {
                href: "/play",
                title: "Chess Arena",
                sub: "Live & practice bot",
                bg: "var(--peach)",
                icon: "♞",
              },
            ].map((tool) => (
              <Link
                key={tool.href}
                href={tool.href}
                className="flex min-h-[120px] flex-col items-center justify-center gap-2 rounded-[20px] border border-[var(--border)] bg-[var(--card2)] p-3 text-center text-[var(--text)] no-underline transition-transform hover:-translate-y-0.5"
              >
                <span
                  aria-hidden="true"
                  className="grid h-[46px] w-[46px] place-items-center rounded-full text-[18px] font-bold text-[var(--text)]"
                  style={{ backgroundColor: tool.bg }}
                >
                  {tool.icon}
                </span>
                <span className="text-[14px] font-semibold leading-tight">
                  {tool.title}
                </span>
                <span className="text-[11.5px] text-[var(--text-muted)]">
                  {tool.sub}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Compact Campus Life Photo Banner (v17 Studio .pband.sm) */}
      <section
        aria-label="Campus life"
        className="relative min-h-[168px] overflow-hidden rounded-[28px] bg-[#1C1D22] text-white"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/lecture-qa.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(16,16,20,.92) 0%, rgba(16,16,20,.78) 48%, rgba(16,16,20,.30) 100%)",
          }}
        />
        <div className="relative z-10 flex min-h-[168px] flex-col justify-between gap-4 p-6 sm:flex-row sm:items-end sm:px-8 sm:py-7">
          <div className="max-w-[540px] space-y-1.5">
            <span className="inline-flex h-[28px] items-center rounded-full border border-white/15 bg-white/15 px-3 text-[12px] font-semibold text-white backdrop-blur-md">
              Across Sri Lanka
            </span>
            <h2 className="text-[26px] font-normal leading-[1.08] tracking-[-0.03em] text-white sm:text-[32px]">
              Campus <strong className="font-bold">life</strong>
            </h2>
            <p className="text-[14px] text-white/80">
              Hackathons, tech talks, faculty announcements, and student stories from every campus.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/events"
              className="inline-flex h-[44px] items-center rounded-full bg-white px-5 text-[13.5px] font-bold text-[#111113] no-underline transition-opacity hover:opacity-90"
            >
              Uni events
            </Link>
            <Link
              href="/news"
              className="inline-flex h-[44px] items-center rounded-full border border-white/25 bg-white/15 px-5 text-[13.5px] font-semibold text-white no-underline backdrop-blur-md transition-colors hover:bg-white/25"
            >
              Uni news
            </Link>
          </div>
        </div>
      </section>

      {/* Upcoming Deadlines List */}
      <section aria-labelledby="upcoming-deadlines-heading">
        <Card className="flex flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="upcoming-deadlines-heading"
                className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text)]"
              >
                Upcoming deadlines
              </h2>
              <p className="text-[13px] text-[var(--text-muted)]">
                Sorted by nearest closing date from Career Hub listings.
              </p>
            </div>
            <Link
              href="/career-hub"
              className="inline-flex h-[36px] items-center rounded-full border border-[var(--line2)] bg-[var(--card2)] px-4 text-[13px] font-semibold text-[var(--text)] no-underline hover:bg-[var(--soft)]"
            >
              All vacancies &gt;
            </Link>
          </div>

          {upcomingDeadlines.length === 0 ? (
            <p className="py-4 text-[14px] text-[var(--text-muted)]">
              No upcoming deadlines yet. Browse Career Hub or track your external applications.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {upcomingDeadlines.map((vacancy) => {
                const saved = savedIds.includes(vacancy.id);
                return (
                  <li
                    key={vacancy.id}
                    className="flex flex-col gap-3 rounded-[18px] border border-[var(--border)] bg-[var(--card2)] p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--lav)] font-mono text-[12px] font-bold text-[var(--text)]"
                      >
                        {getCompanyInitials(vacancy.company)}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={`/career-hub/${vacancy.id}`}
                          className="block truncate text-[15px] font-semibold text-[var(--text)] no-underline hover:underline"
                        >
                          {vacancy.title}
                        </Link>
                        <p className="truncate text-[13px] text-[var(--text-muted)]">
                          {vacancy.company} · {vacancy.type}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      {saved && (
                        <span className="rounded-full bg-[var(--mint-bg)] px-2.5 py-0.5 font-mono text-[11.5px] font-bold text-[var(--mint-ink)]">
                          Saved
                        </span>
                      )}
                      <DeadlineBadge deadline={vacancy.deadline} />
                      <Link
                        href={`/career-hub/${vacancy.id}`}
                        className="inline-flex h-[34px] items-center rounded-full bg-[var(--accent-fill)] px-3.5 text-[12.5px] font-bold text-[var(--on-accent-fill)] no-underline"
                      >
                        Open
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
