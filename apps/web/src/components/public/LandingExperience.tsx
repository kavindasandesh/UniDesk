"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Logo } from "@unidesk/ui/Logo";
import { useTheme } from "@/components/ThemeProvider";
import {
  SL_DISTRICTS,
  SL_GROUP_LABELS,
  SL_INSTITUTIONS,
  type InstitutionGroup,
} from "@/lib/lanka/institutions";

export interface LandingLiveStats {
  publishedEvents: number;
  publishedVacancies: number;
  availableGear: number;
}

export interface LandingVacancyPreview {
  id: string;
  title: string;
  company: string;
  type: string;
  deadline: string | null;
}

export interface LandingEventPreview {
  id: string;
  title: string;
  university: string;
  ticketPriceLkr: number;
  seatsLeft: number;
}

function CountUpNumber({
  target,
  suffix = "",
}: {
  target: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [value, setValue] = useState(target);
  const hasAnimatedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || target <= 0) return;
    if (
      typeof window === "undefined" ||
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    let rafId = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting || hasAnimatedRef.current) return;
        hasAnimatedRef.current = true;
        observer.disconnect();

        let start: number | null = null;
        const duration = 1100;
        const step = (ts: number) => {
          if (start === null) start = ts;
          const p = Math.min(1, (ts - start) / duration);
          const eased = 1 - Math.pow(1 - p, 3);
          setValue(Math.round(target * eased));
          if (p < 1) {
            rafId = window.requestAnimationFrame(step);
          }
        };
        rafId = window.requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [target]);

  return (
    <span ref={ref} className="tabular-nums">
      {value}
      {suffix}
    </span>
  );
}

interface HeroSlide {
  short: string;
  tag: string;
  headlinePre: string;
  headlineAccent: string;
  headlinePost: string;
  desc: string;
  ctaLabel: string;
  ctaHref: string;
  secLabel?: string;
  secHref?: string;
}

const HERO_SLIDES: readonly HeroSlide[] = [
  {
    short: "Every campus",
    tag: "Free for every university student in Sri Lanka",
    headlinePre: "Your whole uni life, on ",
    headlineAccent: "one desk.",
    headlinePost: "",
    desc: "From Colombo to Jaffna: internships, group projects, a document scanner, lab-gear borrowing, uni events and your GPA, in one free app.",
    ctaLabel: "Create free account",
    ctaHref: "/signup",
    secLabel: "Scan without signing up",
    secHref: "/pdf-tools",
  },
  {
    short: "Internships",
    tag: "Career hub",
    headlinePre: "Land your ",
    headlineAccent: "internship",
    headlinePost: " or industrial training",
    desc: "Roles from Sri Lankan companies with deadline countdowns, an application tracker from saved to offer, and interview prep guides.",
    ctaLabel: "Find internships",
    ctaHref: "/signup",
    secLabel: "Browse events",
    secHref: "/events",
  },
  {
    short: "Study together",
    tag: "Projects & resources",
    headlinePre: "Study together, ",
    headlineAccent: "ship projects",
    headlinePost: " together",
    desc: "Invite your group with a 6-character code, split Kanban tasks, track expenses, and bring in a lecturer or mentor.",
    ctaLabel: "Start a project",
    ctaHref: "/signup",
    secLabel: "Explore GPA tools",
    secHref: "/gpa-calculator",
  },
  {
    short: "Uni events",
    tag: "Events & tickets",
    headlinePre: "Every campus event, ",
    headlineAccent: "one tap",
    headlinePost: " to book",
    desc: "Workshops, hackathons, career talks and concerts at universities across Sri Lanka with instant seat reservation.",
    ctaLabel: "Browse events",
    ctaHref: "/events",
    secLabel: "Create free account",
    secHref: "/signup",
  },
  {
    short: "Graduation",
    tag: "Track your progress",
    headlinePre: "From first lecture to ",
    headlineAccent: "convocation",
    headlinePost: "",
    desc: "Track your GPA on the Sri Lankan 4.0 or 4.2 scale, see your Honours class at a glance, and calculate your target.",
    ctaLabel: "Calculate my GPA",
    ctaHref: "/gpa-calculator",
    secLabel: "Create free account",
    secHref: "/signup",
  },
];

interface FeatureItem {
  id: string;
  title: string;
  short: string;
  badge: string;
  points: readonly string[];
  ctaLabel: string;
  ctaHref: string;
  previewMetrics: ReadonlyArray<{ label: string; value: string }>;
}

const FEATURES: readonly FeatureItem[] = [
  {
    id: "careers",
    title: "Internships & careers",
    short: "Roles, tracker and interview prep",
    badge: "Career Hub",
    points: [
      "Internships, industrial training and graduate roles from Sri Lankan companies",
      "Deadline countdowns and filters by field, district and work mode",
      "Track every application from saved to interview and offer",
    ],
    ctaLabel: "Browse internships",
    ctaHref: "/signup",
    previewMetrics: [
      { label: "Tracker stages", value: "Saved → Offer" },
      { label: "Prep guides", value: "STAR + CV" },
      { label: "Alerts", value: "Deadline countdown" },
    ],
  },
  {
    id: "projects",
    title: "Project manager",
    short: "Tasks, budget, timeline, mentor",
    badge: "Group Projects",
    points: [
      "Invite your team with a link or a project code",
      "4-column Kanban tasks, expense ledger, milestones and timeline",
      "Bring in a lecturer or mentor with single-use invites and discussion",
    ],
    ctaLabel: "Start a project",
    ctaHref: "/signup",
    previewMetrics: [
      { label: "Task board", value: "4 columns" },
      { label: "Budgeting", value: "LKR / Multi-currency" },
      { label: "Invites", value: "Team + Mentor" },
    ],
  },
  {
    id: "resources",
    title: "Resource marketplace",
    short: "Borrow, lend and share study notes",
    badge: "Marketplace",
    points: [
      "Borrow lab gear, Arduinos, multimeters or textbooks from nearby students",
      "Share past papers, lecture slides and study links with your faculty",
      "Built-in borrow request workflow with accept, decline and withdraw",
    ],
    ctaLabel: "Create account to browse",
    ctaHref: "/signup",
    previewMetrics: [
      { label: "Lab gear", value: "New / Good / Fair" },
      { label: "Study notes", value: "Past papers & PDFs" },
      { label: "Requests", value: "Direct owner approval" },
    ],
  },
  {
    id: "studio",
    title: "Scanner & PDF tools",
    short: "Phone camera to clean PDF",
    badge: "100% In-Browser",
    points: [
      "Automatic edge detection with keyboard & drag corner adjustment",
      "Merge, split, rotate, compress, watermark and PDF-to-images",
      "Everything runs locally in your browser — files never leave your device",
    ],
    ctaLabel: "Open PDF tools",
    ctaHref: "/pdf-tools",
    previewMetrics: [
      { label: "Upload to server", value: "0 bytes" },
      { label: "Tools", value: "8 browser tools" },
      { label: "Privacy", value: "Cleared in 30 min" },
    ],
  },
  {
    id: "gpa",
    title: "GPA tracker",
    short: "Sri Lankan 4.0 and 4.2 scales",
    badge: "Academic",
    points: [
      "UGC 4.0 (A+ and A = 4.0) and 4.2 scales plus international scales",
      "Honours classification at a glance: First, Second Upper, Second Lower",
      "Target GPA calculator showing the average needed in remaining credits",
    ],
    ctaLabel: "Calculate my GPA",
    ctaHref: "/gpa-calculator",
    previewMetrics: [
      { label: "First Class", value: "3.70+" },
      { label: "Second Upper", value: "3.30+" },
      { label: "Scales", value: "4.0 / 4.2 / Global" },
    ],
  },
  {
    id: "events",
    title: "Uni events & tickets",
    short: "Book and check in with a code",
    badge: "Campus Events",
    points: [
      "Browse workshops, hackathons, career fairs and shows across 25 districts",
      "Atomic seat reservation preventing overbooking on the last ticket",
      "Shareable event links and instant ticket codes",
    ],
    ctaLabel: "Browse events",
    ctaHref: "/events",
    previewMetrics: [
      { label: "Districts", value: `${SL_DISTRICTS.length} covered` },
      { label: "Booking", value: "Instant ticket code" },
      { label: "Filters", value: "Category & time" },
    ],
  },
];

const FAQS: ReadonlyArray<readonly [string, string]> = [
  [
    "Is UniDesk free?",
    "Yes. UniDesk is free for university students in Sri Lanka with no hidden paywalls on projects, PDF tools, GPA tracking, or campus events.",
  ],
  [
    "Do I need an account?",
    "You can use the public GPA calculator, browse events, read university info, and try PDF tools without an account. Projects, Saved Links, Career Hub, and Chess require a free account.",
  ],
  [
    "Are my documents uploaded?",
    "No. Document scanning and all PDF Studio tools run inside your browser using local WebAssembly/JavaScript workers. Your files never leave your device.",
  ],
  [
    "Which universities and institutes can join?",
    "All state universities, KDU, OUSL, institutes such as UCSC, SLIATE and NIBM, private universities like SLIIT, NSBM, IIT and CINEC, and professional bodies like CA Sri Lanka and IESL.",
  ],
  [
    "Does the GPA calculator use the Sri Lankan system?",
    "Yes. It supports the UGC 4.0 grade-point scale (A+ and A = 4.0) with First Class, Second Class Upper and Lower, and Pass, as well as the 4.2 scale.",
  ],
  [
    "Can lecturers and mentors use it?",
    "Yes. Lecturers and mentors can join projects via single-use invite links with read-only access by default, or expanded permissions granted by the project owner.",
  ],
];

const CHESS_INIT = [
  "rnbqkbnr",
  "pppppppp",
  "........",
  "........",
  "........",
  "........",
  "PPPPPPPP",
  "RNBQKBNR",
];

const PIECE_GLYPH: Record<string, string> = {
  k: "♚",
  q: "♛",
  r: "♜",
  b: "♝",
  n: "♞",
  p: "♟",
  K: "♔",
  Q: "♕",
  R: "♖",
  B: "♗",
  N: "♘",
  P: "♙",
};

const CAMPUS_BADGES = [
  { code: "UoM", bg: "#818CF8" },
  { code: "USJ", bg: "#34D399" },
  { code: "UoC", bg: "#2DD4BF" },
  { code: "UoP", bg: "#60A5FA" },
  { code: "SLIIT", bg: "#FB7185" },
  { code: "NSBM", bg: "#F59E0B" },
] as const;

export function LandingExperience({
  isAuthenticated,
  liveStats,
  topVacancies,
  topEvents,
}: {
  isAuthenticated: boolean;
  liveStats: LandingLiveStats;
  topVacancies: LandingVacancyPreview[];
  topEvents: LandingEventPreview[];
}) {
  const { theme, toggleTheme } = useTheme();
  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const [activeFeatureIdx, setActiveFeatureIdx] = useState(0);
  const [uniQuery, setUniQuery] = useState("");
  const [uniGroup, setUniGroup] = useState<"" | "state" | "priv" | "inst" | "prof">("");

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      if (!paused && !document.hidden) {
        setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
      }
    }, 6500);
    return () => window.clearInterval(timer);
  }, [paused]);

  const activeSlide = HERO_SLIDES[slideIdx] ?? HERO_SLIDES[0]!;
  const activeFeature = FEATURES[activeFeatureIdx] ?? FEATURES[0]!;

  const stateUniCount = useMemo(
    () =>
      SL_INSTITUTIONS.filter((x) => x.group === "state" || x.group === "public").length,
    [],
  );

  const filteredUnis = useMemo(() => {
    const q = uniQuery.trim().toLowerCase();
    return SL_INSTITUTIONS.filter((inst) => {
      if (uniGroup === "state" && inst.group !== "state" && inst.group !== "public") {
        return false;
      }
      if (uniGroup === "priv" && inst.group !== "priv") return false;
      if (uniGroup === "inst" && inst.group !== "inst" && inst.group !== "pg") return false;
      if (uniGroup === "prof" && inst.group !== "prof") return false;
      if (
        q &&
        !inst.name.toLowerCase().includes(q) &&
        !inst.shortName.toLowerCase().includes(q) &&
        !inst.district.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [uniQuery, uniGroup]);

  const acrylicCard =
    "acrylic-card rounded-[12px] border border-[var(--border)]";

  const acrylicButton =
    "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)]/80 px-4 py-2.5 text-[15px] font-medium text-[var(--text)] no-underline backdrop-blur-md transition-colors duration-150 hover:border-[var(--accent)]/60 hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]";

  const primaryButton =
    "inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] bg-[var(--accent)] px-5 py-2.5 text-[15px] font-semibold text-[var(--on-accent)] no-underline shadow-[0_8px_24px_-6px_rgba(184,240,30,0.35)] transition-[filter,transform] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]";

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[var(--bg)] text-[var(--text)]">
      {/* Login-matching grid backdrop + ambient depth glows */}
      <div
        aria-hidden="true"
        className="acrylic-grid-backdrop pointer-events-none fixed inset-0 z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_80%_55%_at_18%_8%,rgba(184,240,30,0.11),transparent_60%),radial-gradient(circle_at_85%_18%,rgba(47,143,91,0.11),transparent_48%),radial-gradient(circle_at_50%_95%,rgba(111,108,190,0.08),transparent_55%)]"
      />

      {/* Sticky Acrylic Header */}
      <header className="acrylic-panel sticky top-0 z-40 border-b border-[var(--border)]">
        <div className="mx-auto flex h-[72px] max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-6">
          <Logo variant="responsive" size="sm" href="/" />

          <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
            {[
              ["#features", "Features"],
              ["#universities", "Universities"],
              ["#how-it-works", "How it works"],
              ["/events", "Events"],
              ["/gpa-calculator", "GPA calculator"],
              ["/play", "Chess"],
              ["#faq", "FAQ"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                className="inline-flex min-h-[44px] items-center rounded-[8px] px-3 text-[14px] font-medium text-[var(--text-muted)] no-underline transition-colors hover:bg-white/5 hover:text-[var(--text)]"
              >
                {label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              title={theme === "dark" ? "Light theme" : "Dark theme"}
              className="inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)]/80 text-[var(--text)] backdrop-blur-md transition-colors hover:bg-[var(--surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              {theme === "dark" ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-5 w-5"
                >
                  <circle cx="10" cy="10" r="3.5" stroke="currentColor" strokeWidth="1.6" />
                  <path
                    d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  className="h-5 w-5"
                >
                  <path
                    d="M15.8 12.6A6.5 6.5 0 0 1 7.4 4.2a6.5 6.5 0 1 0 8.4 8.4Z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>
            {isAuthenticated ? (
              <Link href="/dashboard" className={primaryButton}>
                Open Dashboard →
              </Link>
            ) : (
              <>
                <Link href="/login" className={acrylicButton}>
                  Log In
                </Link>
                <Link href="/signup" className={primaryButton}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1180px] space-y-16 px-4 py-8 sm:space-y-20 sm:px-6 sm:py-12">
        {/* Hero Acrylic Window & Interactive Carousel */}
        <section
          aria-roledescription="carousel"
          aria-label="UniDesk highlights"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0]?.clientX ?? null;
          }}
          onTouchEnd={(e) => {
            const startX = touchStartX.current;
            touchStartX.current = null;
            if (startX === null) return;
            const dx = (e.changedTouches[0]?.clientX ?? startX) - startX;
            if (Math.abs(dx) > 48) {
              setSlideIdx((prev) =>
                dx < 0
                  ? (prev + 1) % HERO_SLIDES.length
                  : (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length,
              );
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
            } else if (e.key === "ArrowLeft") {
              setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
            }
          }}
          tabIndex={0}
          className={`acrylic-card relative overflow-hidden rounded-[20px] border border-[var(--border)] p-6 sm:p-10 lg:p-12 ${
            paused ? "hero-paused" : ""
          }`}
        >
          <div
            aria-hidden="true"
            className="acrylic-noise pointer-events-none absolute inset-0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(184,240,30,0.16),transparent_70%)]"
          />

          <div className="relative grid items-center gap-8 lg:grid-cols-[1.35fr_0.9fr]">
            <div key={slideIdx} className="hero-slide-enter space-y-5">
              <span className="inline-flex min-h-[32px] items-center gap-2 rounded-full border border-white/15 bg-[rgba(15,16,20,0.55)] px-3.5 py-1 text-[13px] font-medium text-[var(--text)] backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                {activeSlide.tag}
              </span>

              {slideIdx === 0 ? (
                <h1 className="font-[family-name:var(--font-brand)] text-[36px] font-extrabold leading-[1.08] tracking-tight text-[var(--text)] sm:text-[48px] lg:text-[54px]">
                  {activeSlide.headlinePre}
                  <span className="text-[var(--accent)]">{activeSlide.headlineAccent}</span>
                  {activeSlide.headlinePost}
                </h1>
              ) : (
                <h2 className="font-[family-name:var(--font-brand)] text-[36px] font-extrabold leading-[1.08] tracking-tight text-[var(--text)] sm:text-[48px] lg:text-[54px]">
                  {activeSlide.headlinePre}
                  <span className="text-[var(--accent)]">{activeSlide.headlineAccent}</span>
                  {activeSlide.headlinePost}
                </h2>
              )}

              <p className="prose-measure text-[17px] leading-relaxed text-[var(--text-muted)]">
                {activeSlide.desc}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link href={activeSlide.ctaHref} className={primaryButton}>
                  {activeSlide.ctaLabel} →
                </Link>
                {activeSlide.secLabel && activeSlide.secHref && (
                  <Link href={activeSlide.secHref} className={acrylicButton}>
                    {activeSlide.secLabel}
                  </Link>
                )}
              </div>
            </div>

            {/* Floating Acrylic Slide-Aware Preview Widget */}
            <div
              key={`widget-${slideIdx}`}
              className="hero-slide-enter acrylic-panel rounded-[16px] border border-[var(--border)] p-6"
            >
              {slideIdx === 0 && (
                <>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-[family-name:var(--font-brand)] text-[44px] font-extrabold leading-none text-[var(--text)]">
                      {SL_INSTITUTIONS.length}+
                    </span>
                    <span className="rounded-full border border-[var(--accent)]/35 bg-[var(--accent)]/12 px-2.5 py-0.5 font-mono text-[12px] text-[var(--accent)]">
                      {SL_DISTRICTS.length} districts
                    </span>
                  </div>
                  <p className="mt-2 text-[15px] text-[var(--text-muted)]">
                    universities, campuses &amp; institutes across Sri Lanka
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {CAMPUS_BADGES.map((b) => (
                      <span
                        key={b.code}
                        className="inline-flex h-10 min-w-[48px] items-center justify-center rounded-full border border-white/15 px-2.5 font-mono text-[12px] font-bold text-[var(--on-accent)] shadow-sm"
                        style={{ backgroundColor: b.bg }}
                      >
                        {b.code}
                      </span>
                    ))}
                  </div>
                </>
              )}

              {slideIdx === 1 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[12px] uppercase tracking-wider text-[var(--accent)]">
                      Live Opportunities
                    </span>
                    <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                      {liveStats.publishedVacancies} open
                    </span>
                  </div>
                  <div className="space-y-2">
                    {topVacancies.length > 0 ? (
                      topVacancies.map((v) => (
                        <Link
                          key={v.id}
                          href={isAuthenticated ? `/career-hub/${v.id}` : "/signup"}
                          className="flex items-center justify-between gap-2 rounded-[8px] border border-white/10 bg-white/[0.03] px-3 py-2 text-[13px] no-underline transition-colors hover:border-[var(--accent)]/40"
                        >
                          <span className="truncate font-medium text-[var(--text)]">
                            {v.title} · {v.company}
                          </span>
                          <span className="shrink-0 font-mono text-[11px] text-[var(--accent)]">
                            {v.deadline ?? v.type}
                          </span>
                        </Link>
                      ))
                    ) : (
                      <p className="rounded-[8px] border border-white/10 bg-white/[0.03] px-3 py-3 text-[13px] text-[var(--text-muted)]">
                        Create a free account to browse verified internships &amp; track applications.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {slideIdx === 2 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[12px] uppercase tracking-wider text-[var(--accent)]">
                      Project Workspace
                    </span>
                    <span className="rounded-[6px] border border-[var(--accent)]/40 bg-[var(--accent)]/12 px-2 py-0.5 font-mono text-[12px] text-[var(--accent)]">
                      Code: K7Q2MX
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-[12px]">
                    {[
                      ["To do", "PCB layout"],
                      ["Doing", "PID tuning"],
                      ["Done", "CAD chassis"],
                    ].map(([col, task]) => (
                      <div
                        key={col}
                        className="rounded-[8px] border border-white/10 bg-white/[0.03] p-2.5"
                      >
                        <div className="font-mono text-[11px] text-[var(--text-muted)]">{col}</div>
                        <div className="mt-1 font-medium text-[var(--text)]">{task}</div>
                      </div>
                    ))}
                  </div>
                  <p className="text-[13px] text-[var(--text-muted)]">
                    4-column Kanban, LKR budget ledger, milestones &amp; mentor invites.
                  </p>
                </div>
              )}

              {slideIdx === 3 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[12px] uppercase tracking-wider text-[var(--accent)]">
                      Upcoming Events
                    </span>
                    <span className="rounded-full border border-white/12 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                      {liveStats.publishedEvents} published
                    </span>
                  </div>
                  <div className="space-y-2">
                    {topEvents.length > 0 ? (
                      topEvents.map((ev) => (
                        <Link
                          key={ev.id}
                          href={`/events/${ev.id}`}
                          className="flex items-center justify-between gap-2 rounded-[8px] border border-white/10 bg-white/[0.03] px-3 py-2.5 text-[13px] no-underline transition-colors hover:border-[var(--accent)]/40"
                        >
                          <span className="truncate font-medium text-[var(--text)]">{ev.title}</span>
                          <span className="shrink-0 font-mono text-[11px] text-[var(--accent)]">
                            {ev.ticketPriceLkr === 0 ? "Free" : `LKR ${ev.ticketPriceLkr}`} ·{" "}
                            {ev.seatsLeft} left
                          </span>
                        </Link>
                      ))
                    ) : (
                      <p className="rounded-[8px] border border-white/10 bg-white/[0.03] px-3 py-3 text-[13px] text-[var(--text-muted)]">
                        Explore workshops, hackathons, and campus events across {SL_DISTRICTS.length} districts.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {slideIdx === 4 && (
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="font-[family-name:var(--font-brand)] text-[40px] font-extrabold leading-none text-[var(--accent)]">
                      3.82
                    </span>
                    <span className="rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/15 px-3 py-1 font-mono text-[12px] font-semibold text-[var(--accent)]">
                      First Class
                    </span>
                  </div>
                  <p className="text-[14px] text-[var(--text-muted)]">
                    UGC 4.0 &amp; 4.2 scales, Honours thresholds, and target GPA planner.
                  </p>
                </div>
              )}

              <div className="mt-5 grid grid-cols-2 gap-2.5 border-t border-white/10 pt-4 text-[13px]">
                <div className="rounded-[8px] border border-white/10 bg-white/[0.03] px-3 py-2">
                  <div className="font-mono text-[16px] font-bold text-[var(--accent)]">
                    {liveStats.publishedVacancies > 0 ? liveStats.publishedVacancies : "Live"}
                  </div>
                  <div className="text-[var(--text-muted)]">Open roles</div>
                </div>
                <div className="rounded-[8px] border border-white/10 bg-white/[0.03] px-3 py-2">
                  <div className="font-mono text-[16px] font-bold text-[var(--text)]">
                    {liveStats.publishedEvents > 0 ? liveStats.publishedEvents : "Active"}
                  </div>
                  <div className="text-[var(--text-muted)]">Campus events</div>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Carousel Tabs & Controls */}
          <div className="relative mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <div role="tablist" aria-label="Highlight slides" className="flex flex-wrap gap-2">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.short}
                  type="button"
                  role="tab"
                  aria-selected={slideIdx === idx}
                  onClick={() => setSlideIdx(idx)}
                  className={`relative min-h-[44px] overflow-hidden rounded-[8px] border px-3.5 text-[13px] font-medium transition-all ${
                    slideIdx === idx
                      ? "border-[var(--accent)]/60 bg-[var(--accent)]/15 text-[var(--accent)]"
                      : "border-white/10 bg-white/[0.03] text-[var(--text-muted)] hover:border-white/20 hover:text-[var(--text)]"
                  }`}
                >
                  <span>{s.short}</span>
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10"
                  >
                    {slideIdx === idx && (
                      <span
                        key={`prog-${slideIdx}`}
                        className="hero-progress-bar block h-full w-full bg-[var(--accent)]"
                      />
                    )}
                    {idx < slideIdx && (
                      <span className="block h-full w-full bg-[var(--accent)]/50" />
                    )}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() =>
                  setSlideIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                }
                className={acrylicButton}
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length)}
                className={acrylicButton}
              >
                →
              </button>
            </div>
          </div>
        </section>

        {/* Stats Strip */}
        <section
          aria-label="Platform numbers"
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
        >
          {(
            [
              { target: stateUniCount, suffix: "", label: "state universities" },
              { target: SL_INSTITUTIONS.length, suffix: "+", label: "campuses & institutes" },
              { target: SL_DISTRICTS.length, suffix: "", label: "districts covered" },
              { target: 12, suffix: "", label: "tools in one app" },
              { text: "Free", label: "to join" },
            ] as const
          ).map((item) => (
            <div key={item.label} className={`${acrylicCard} px-5 py-4`}>
              <div className="font-mono text-[26px] font-bold text-[var(--accent)]">
                {"text" in item ? (
                  item.text
                ) : (
                  <CountUpNumber target={item.target} suffix={item.suffix} />
                )}
              </div>
              <div className="mt-1 text-[14px] text-[var(--text-muted)]">{item.label}</div>
            </div>
          ))}
        </section>

        {/* Interactive Feature Explorer */}
        <section id="features" className="scroll-mt-24 space-y-6">
          <div className="space-y-2">
            <h2 className="font-[family-name:var(--font-brand)] text-[28px] font-bold tracking-tight text-[var(--text)] sm:text-[34px]">
              Everything a student needs,{" "}
              <span className="text-[var(--accent)]">in one place</span>
            </h2>
            <p className="text-[16px] text-[var(--text-muted)]">
              Pick a module below to explore what it does.
            </p>
          </div>

          <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
            <div
              role="tablist"
              aria-label="UniDesk modules"
              className="flex flex-col gap-2"
            >
              {FEATURES.map((feat, idx) => (
                <button
                  key={feat.id}
                  type="button"
                  role="tab"
                  aria-selected={activeFeatureIdx === idx}
                  onClick={() => setActiveFeatureIdx(idx)}
                  className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[12px] border px-4 py-3 text-left backdrop-blur-xl transition-all ${
                    activeFeatureIdx === idx
                      ? "border-[var(--accent)] bg-[rgba(184,240,30,0.12)] text-[var(--text)] shadow-[0_0_0_1px_rgba(184,240,30,0.3)]"
                      : "border-white/10 bg-[rgba(23,25,32,0.55)] text-[var(--text-muted)] hover:border-white/20 hover:text-[var(--text)]"
                  }`}
                >
                  <div>
                    <div className="text-[15px] font-semibold text-[var(--text)]">
                      {feat.title}
                    </div>
                    <div className="text-[13px] text-[var(--text-muted)]">{feat.short}</div>
                  </div>
                  <span aria-hidden="true" className="text-[var(--accent)]">
                    →
                  </span>
                </button>
              ))}
            </div>

            <div
              role="tabpanel"
              aria-label={activeFeature.title}
              className={`${acrylicCard} flex flex-col justify-between gap-6 p-6 sm:p-8`}
            >
              <div className="space-y-4">
                <span className="inline-flex rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/12 px-3 py-1 font-mono text-[12px] font-medium text-[var(--accent)]">
                  {activeFeature.badge}
                </span>
                <h3 className="font-[family-name:var(--font-brand)] text-[26px] font-bold text-[var(--text)]">
                  {activeFeature.title}
                </h3>
                <ul className="space-y-3 text-[16px] text-[var(--text-muted)]">
                  {activeFeature.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 font-bold text-[var(--accent)]"
                      >
                        ✓
                      </span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-3">
                  {activeFeature.previewMetrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-[10px] border border-white/10 bg-[rgba(15,16,20,0.55)] px-3.5 py-3"
                    >
                      <div className="font-mono text-[14px] font-semibold text-[var(--text)]">
                        {m.value}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[var(--text-muted)]">
                        {m.label}
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <Link href={activeFeature.ctaHref} className={primaryButton}>
                    {activeFeature.ctaLabel} →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* No Sign-Up Needed Split Band */}
        <section className={`${acrylicCard} grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-2`}>
          <div className="space-y-4">
            <span className="inline-flex rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/15 px-3 py-1 font-mono text-[12px] font-semibold text-[var(--accent)]">
              No sign-up needed
            </span>
            <h2 className="font-[family-name:var(--font-brand)] text-[28px] font-bold text-[var(--text)]">
              Scan it now, sign up later
            </h2>
            <p className="text-[16px] leading-relaxed text-[var(--text-muted)]">
              Open the document scanner or PDF tools right in your browser, photograph a lab sheet
              or merge lecture notes, and download a clean PDF in seconds.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link href="/pdf-tools" className={primaryButton}>
                Open PDF tools
              </Link>
              <Link href="/gpa-calculator" className={acrylicButton}>
                Try GPA calculator
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              "Automatic page edge detection",
              "Shadow removal & black-and-white modes",
              "Merge, split, rotate, compress, watermark",
              "Files never leave your device",
            ].map((item) => (
              <div
                key={item}
                className="flex items-start gap-2.5 rounded-[10px] border border-white/10 bg-[rgba(15,16,20,0.58)] p-4 text-[14px] text-[var(--text)]"
              >
                <span aria-hidden="true" className="font-bold text-[var(--accent)]">
                  ✓
                </span>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </section>

        {/* How Projects Work */}
        <section id="how-it-works" className="scroll-mt-24 space-y-6">
          <h2 className="font-[family-name:var(--font-brand)] text-[28px] font-bold tracking-tight text-[var(--text)] sm:text-[34px]">
            How projects work on UniDesk
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              [
                "01",
                "Create a project",
                "Name it, pick a course, set the start date, deadline and budget. You get a team code automatically.",
              ],
              [
                "02",
                "Bring your team in",
                "Copy a WhatsApp-ready invite or share the code. Lecturers and mentors join via single-use invite links.",
              ],
              [
                "03",
                "Ship it together",
                "Move tasks across the 4-column board, log expenses, track milestones, and discuss in team chat.",
              ],
            ].map(([num, title, desc]) => (
              <div key={num} className={`${acrylicCard} space-y-3 p-6`}>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-[10px] border border-[var(--accent)]/40 bg-[var(--accent)]/15 font-mono text-[14px] font-bold text-[var(--accent)]">
                  {num}
                </span>
                <h3 className="text-[19px] font-semibold text-[var(--text)]">{title}</h3>
                <p className="text-[15px] leading-relaxed text-[var(--text-muted)]">{desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Chess Arena Preview */}
        <section className={`${acrylicCard} grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.1fr_0.9fr]`}>
          <div className="space-y-4">
            <span className="inline-flex rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[12px] text-[var(--text-muted)]">
              Local + Practice Bot + Online Match
            </span>
            <h2 className="font-[family-name:var(--font-brand)] text-[28px] font-bold text-[var(--text)]">
              Study break? Play Chess.
            </h2>
            <p className="text-[16px] leading-relaxed text-[var(--text-muted)]">
              Challenge the practice bot, play pass-and-play with a friend, or create a live
              server-validated match link with real clocks and PGN export.
            </p>
            <div>
              <Link href="/play" className={primaryButton}>
                Play chess →
              </Link>
            </div>
          </div>

          <div
            aria-label="Chess board preview"
            className="mx-auto grid aspect-square w-full max-w-[280px] grid-cols-8 overflow-hidden rounded-[10px] border border-white/15 shadow-xl"
          >
            {CHESS_INIT.flatMap((row, r) =>
              row.split("").map((ch, c) => {
                const dark = (r + c) % 2 === 1;
                const glyph = ch !== "." ? PIECE_GLYPH[ch] : "";
                const isWhitePiece = ch !== "." && ch === ch.toUpperCase();
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`flex items-center justify-center text-[20px] leading-none select-none ${
                      dark ? "bg-[#1A2018]" : "bg-[#2C313D]"
                    } ${isWhitePiece ? "text-[var(--accent)]" : "text-[var(--text)]"}`}
                  >
                    {glyph}
                  </div>
                );
              }),
            )}
          </div>
        </section>

        {/* Sri Lankan Universities Explorer */}
        <section id="universities" className="scroll-mt-24 space-y-6">
          <div className="space-y-2">
            <h2 className="font-[family-name:var(--font-brand)] text-[28px] font-bold tracking-tight text-[var(--text)] sm:text-[34px]">
              Built for <span className="text-[var(--accent)]">Sri Lankan</span> universities &amp;
              institutes
            </h2>
            <p className="text-[16px] text-[var(--text-muted)]">
              {stateUniCount} state &amp; public universities, {SL_INSTITUTIONS.length - stateUniCount}{" "}
              campuses, institutes and professional bodies across all {SL_DISTRICTS.length} districts.
            </p>
          </div>

          {/* Dual-row scrolling university marquee */}
          <div
            aria-hidden="true"
            className="uni-marquee-wrap uni-marquee-mask space-y-3 overflow-hidden py-1"
          >
            {[0, 1].map((row) => {
              const items = SL_INSTITUTIONS.filter((x) => x.shortName).filter(
                (_, i) => i % 2 === row,
              );
              const doubled = [...items, ...items];
              return (
                <div
                  key={row}
                  className={row === 0 ? "uni-marquee-track" : "uni-marquee-track-rev"}
                >
                  {doubled.map((inst, idx) => (
                    <span
                      key={`${inst.name}-${idx}`}
                      className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-white/12 bg-[rgba(23,25,32,0.68)] px-3.5 py-2 backdrop-blur-md"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] font-mono text-[10px] font-bold text-[var(--accent)]">
                        {inst.shortName.slice(0, 4)}
                      </span>
                      <span className="whitespace-nowrap text-[14px] font-medium text-[var(--text)]">
                        {inst.name}
                      </span>
                    </span>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="search"
              value={uniQuery}
              onChange={(e) => setUniQuery(e.target.value)}
              placeholder="Find your university, abbreviation or district..."
              aria-label="Find your university or institute"
              className="min-h-[44px] w-full rounded-[8px] border border-white/12 bg-[rgba(23,25,32,0.72)] px-4 text-[15px] text-[var(--text)] placeholder:text-[var(--text-muted)] backdrop-blur-md sm:max-w-sm"
            />
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["", "All"],
                  ["state", "State universities"],
                  ["priv", "Private"],
                  ["inst", "Institutes"],
                  ["prof", "Professional"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setUniGroup(key)}
                  className={`min-h-[44px] rounded-full border px-4 text-[13px] font-medium backdrop-blur-md transition-colors ${
                    uniGroup === key
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--on-accent)]"
                      : "border-white/12 bg-[rgba(30,33,41,0.62)] text-[var(--text)] hover:border-white/25"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredUnis.slice(0, 12).map((inst) => (
              <div
                key={inst.name}
                className={`${acrylicCard} flex items-center gap-3.5 px-4 py-3.5`}
              >
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border border-white/15 bg-white/[0.06] font-mono text-[12px] font-bold text-[var(--accent)]">
                  {(inst.shortName || inst.name.slice(0, 3)).slice(0, 4)}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[14px] font-semibold text-[var(--text)]">
                    {inst.name}
                  </div>
                  <div className="text-[12px] text-[var(--text-muted)]">
                    {SL_GROUP_LABELS[inst.group as InstitutionGroup]}
                    {inst.district ? ` · ${inst.district}` : ""}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredUnis.length > 12 && (
            <div>
              <Link href="/universities" className={acrylicButton}>
                View all {filteredUnis.length} institutions →
              </Link>
            </div>
          )}
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="scroll-mt-24 space-y-5">
          <h2 className="font-[family-name:var(--font-brand)] text-[28px] font-bold tracking-tight text-[var(--text)] sm:text-[34px]">
            Questions
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {FAQS.map(([q, a]) => (
              <details key={q} className={`${acrylicCard} group px-5 py-4`}>
                <summary className="flex min-h-[36px] cursor-pointer list-none items-center justify-between gap-3 text-[16px] font-semibold text-[var(--text)]">
                  <span>{q}</span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-[18px] text-[var(--accent)] transition-transform group-open:rotate-45"
                  >
                    +
                  </span>
                </summary>
                <p className="mt-3 border-t border-white/10 pt-3 text-[15px] leading-relaxed text-[var(--text-muted)]">
                  {a}
                </p>
              </details>
            ))}
          </div>
        </section>

        {/* Bottom CTA Window */}
        <section className="relative overflow-hidden rounded-[20px] border border-[var(--accent)]/30 bg-[rgba(23,25,32,0.72)] p-8 text-center shadow-[inset_0_1px_0_rgba(242,242,240,0.12)] backdrop-blur-2xl sm:p-12">
          <div className="mx-auto max-w-2xl space-y-4">
            <span className="inline-flex rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[12px] text-[var(--accent)]">
              From first lecture to convocation
            </span>
            <h2 className="font-[family-name:var(--font-brand)] text-[30px] font-extrabold text-[var(--text)] sm:text-[38px]">
              Bring your uni life to <span className="text-[var(--accent)]">UniDesk</span>
            </h2>
            <p className="text-[16px] text-[var(--text-muted)]">
              Free for every student in Sri Lanka. Set up your workspace in under a minute.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link href="/signup" className={primaryButton}>
                Create free account
              </Link>
              <Link href="/events" className={acrylicButton}>
                Browse events
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/10 bg-[rgba(15,16,20,0.82)] px-4 py-10 backdrop-blur-xl sm:px-6">
        <div className="mx-auto grid max-w-[1180px] gap-8 sm:grid-cols-3">
          <div className="space-y-3">
            <Logo variant="responsive" size="sm" href="/" />
            <p className="text-[14px] text-[var(--text-muted)]">
              The free all-in-one workspace for university students in Sri Lanka.
            </p>
          </div>
          <div className="flex flex-col gap-2 text-[14px]">
            <h3 className="font-semibold text-[var(--text)]">Tools</h3>
            <Link href="/gpa-calculator" className="text-[var(--text-muted)] no-underline hover:text-[var(--accent)]">
              Sri Lanka GPA calculator
            </Link>
            <Link href="/pdf-tools" className="text-[var(--text-muted)] no-underline hover:text-[var(--accent)]">
              Document scanner &amp; PDF tools
            </Link>
            <Link href="/events" className="text-[var(--text-muted)] no-underline hover:text-[var(--accent)]">
              University events &amp; tickets
            </Link>
            <Link href="/play" className="text-[var(--text-muted)] no-underline hover:text-[var(--accent)]">
              Free chess
            </Link>
          </div>
          <div className="flex flex-col gap-2 text-[14px]">
            <h3 className="font-semibold text-[var(--text)]">UniDesk</h3>
            <Link href="/about" className="text-[var(--text-muted)] no-underline hover:text-[var(--accent)]">
              About
            </Link>
            <Link href="/universities" className="text-[var(--text-muted)] no-underline hover:text-[var(--accent)]">
              Universities &amp; institutes
            </Link>
            <Link href="/privacy" className="text-[var(--text-muted)] no-underline hover:text-[var(--accent)]">
              Privacy policy
            </Link>
            <Link href="/terms" className="text-[var(--text-muted)] no-underline hover:text-[var(--accent)]">
              Terms of use
            </Link>
          </div>
        </div>
        <div className="mx-auto mt-8 max-w-[1180px] border-t border-white/10 pt-5 font-mono text-[12px] text-[var(--text-muted)]">
          © {new Date().getFullYear()} UniDesk · Sri Lankan University Student Workspace
        </div>
      </footer>
    </div>
  );
}
