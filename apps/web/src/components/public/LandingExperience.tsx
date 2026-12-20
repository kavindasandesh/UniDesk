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
  img: string;
  pos: string;
  short: string;
  tag: string;
  hPre: string;
  hHighlight: string;
  hPost: string;
  p: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryLabel?: string;
  secondaryHref?: string;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    img: "/images/campus-collage.jpg",
    pos: "center",
    short: "Every campus",
    tag: "Free for every university student in Sri Lanka",
    hPre: "Your whole uni life, on ",
    hHighlight: "one desk",
    hPost: ".",
    p: "From Colombo to Jaffna: internships, group projects, a document scanner, lab-gear borrowing, uni events and your GPA, in one free app.",
    ctaLabel: "Create free account",
    ctaHref: "/signup",
    secondaryLabel: "Scan without signing up",
    secondaryHref: "/pdf-tools",
  },
  {
    img: "/images/career-booth.jpg",
    pos: "center 30%",
    short: "Internships",
    tag: "Career hub",
    hPre: "Land your ",
    hHighlight: "internship",
    hPost: " or industrial training",
    p: "Roles from Sri Lankan companies with deadline countdowns, a tracker from saved to offer, and interview prep.",
    ctaLabel: "Find internships",
    ctaHref: "/signup",
    secondaryLabel: "Upcoming job fairs",
    secondaryHref: "/events",
  },
  {
    img: "/images/library.jpg",
    pos: "center 40%",
    short: "Study together",
    tag: "Projects & resources",
    hPre: "Study together, ",
    hHighlight: "ship projects",
    hPost: " together",
    p: "Invite your group with a code, split tasks, track the budget and bring in a mentor. Share notes and past papers with your faculty.",
    ctaLabel: "Start a project",
    ctaHref: "/signup",
    secondaryLabel: "Browse study resources",
    secondaryHref: "/resources",
  },
  {
    img: "/images/alumni-talk.jpg",
    pos: "center 45%",
    short: "Uni events",
    tag: "Events & tickets",
    hPre: "Every campus event, ",
    hHighlight: "one tap",
    hPost: " to book",
    p: "Workshops, hackathons, career talks and concerts at universities across Sri Lanka. No account needed to book.",
    ctaLabel: "Browse events",
    ctaHref: "/events",
  },
  {
    img: "/images/graduation.jpg",
    pos: "center 60%",
    short: "Graduation",
    tag: "Track your progress",
    hPre: "From first lecture to ",
    hHighlight: "convocation",
    hPost: "",
    p: "Track your GPA on the Sri Lankan 4.0 or 4.2 scale, see your class at a glance, and know what you need for First Class.",
    ctaLabel: "Calculate my GPA",
    ctaHref: "/gpa-calculator",
    secondaryLabel: "Create free account",
    secondaryHref: "/signup",
  },
];

interface FeatureItem {
  t: string;
  s: string;
  img?: string;
  pos?: string;
  badgeColor: string;
  pts: string[];
  ctaLabel: string;
  ctaHref: string;
  soon?: boolean;
}

const FEATURES: FeatureItem[] = [
  {
    t: "Internships & careers",
    s: "Roles, tracker and interview prep",
    img: "/images/career-booth.jpg",
    pos: "center 30%",
    badgeColor: "bg-[var(--accent-bg)] text-[var(--accent-text)]",
    pts: [
      "Internships, industrial training and graduate roles from Sri Lankan companies",
      "Deadline countdowns and filters by field and type",
      "Track every application from saved to offer",
    ],
    ctaLabel: "Browse internships",
    ctaHref: "/signup",
  },
  {
    t: "Project manager",
    s: "Tasks, budget, timeline, mentor",
    img: "/images/library.jpg",
    pos: "center 40%",
    badgeColor: "bg-[var(--mint-bg)] text-[var(--mint-ink)]",
    pts: [
      "Invite your team with a link or a 6-character code",
      "Kanban tasks, budget, milestones and a timeline",
      "Bring in a lecturer or mentor with their own invite link",
    ],
    ctaLabel: "Start a project",
    ctaHref: "/signup",
  },
  {
    t: "Resource marketplace",
    s: "Borrow, lend and trade",
    img: "/images/lecture-qa.jpg",
    pos: "center 35%",
    badgeColor: "bg-[#FDEEDC] text-[#9A5A12]",
    pts: [
      "Borrow an Arduino or a multimeter for a week",
      "Sell or swap components with students nearby",
      "Share past papers, notes and slides with your faculty",
    ],
    ctaLabel: "Browse lab gear",
    ctaHref: "/resources",
  },
  {
    t: "Scanner & PDF tools",
    s: "Phone camera to clean PDF",
    img: "/images/lab-coats.jpg",
    pos: "center 30%",
    badgeColor: "bg-[#E0F7F4] text-[#0F5D54]",
    pts: [
      "Edges found automatically with manual corner adjustment",
      "Merge, split, rotate, compress, watermark and convert PDFs",
      "Everything runs on your device, nothing is uploaded",
    ],
    ctaLabel: "Open the scanner",
    ctaHref: "/pdf-tools",
  },
  {
    t: "GPA tracker",
    s: "Sri Lankan 4.0 and 4.2 scales",
    img: "/images/graduation.jpg",
    pos: "center 60%",
    badgeColor: "bg-[var(--mint-bg)] text-[var(--mint-ink)]",
    pts: [
      "UGC 4.0 and Moratuwa-style 4.2 scales plus international scales",
      "Your class at a glance: First, Second Upper, Second Lower",
      "See the grades you need to hit your target GPA",
    ],
    ctaLabel: "Calculate my GPA",
    ctaHref: "/gpa-calculator",
  },
  {
    t: "Uni events & tickets",
    s: "Book and check in with a code",
    img: "/images/alumni-talk.jpg",
    pos: "center 45%",
    badgeColor: "bg-[#FEF3C7] text-[#9A5A12]",
    pts: [
      "Browse events at universities across all 25 districts",
      "Atomic seat-enforced free or paid tickets",
      "Clubs and faculties publish their own events",
    ],
    ctaLabel: "Browse events",
    ctaHref: "/events",
  },
  {
    t: "Saved Links & Chess",
    s: "Study links & live campus chess",
    img: "/images/campus-collage.jpg",
    pos: "center",
    badgeColor: "bg-[var(--accent-bg)] text-[var(--accent-text)]",
    pts: [
      "Save tutorials, papers, and videos in Saved Links",
      "Play local Pass & Play, practice bot, or live online chess",
      "Built-in clocks, legal move validation, and PGN export",
    ],
    ctaLabel: "Explore workspace",
    ctaHref: "/signup",
  },
];

const FAQ_ITEMS = [
  {
    q: "Is UniDesk free?",
    a: "Yes. UniDesk is completely free for university students in Sri Lanka.",
  },
  {
    q: "Do I need an account?",
    a: "The GPA calculator, PDF tools, and university directory work without an account. Projects, news, careers, events booking, and online chess require a free student account.",
  },
  {
    q: "Are my documents uploaded?",
    a: "No. Scanning and PDF tools run locally inside your browser so your documents stay on your device.",
  },
  {
    q: "Which universities and institutes can join?",
    a: "All 17 state universities, KDU, the Open University, campuses and institutes such as UCSC, SLIATE and NIBM, private universities like SLIIT, NSBM, IIT and CINEC, and professional bodies like CA Sri Lanka and IESL.",
  },
  {
    q: "Does the GPA calculator use the Sri Lankan system?",
    a: "Yes. It uses the UGC 4.0 grade-point scale (A+ and A = 4.0) with First Class, Second Class Upper and Lower, and Pass, plus the 4.2 scale and international scales.",
  },
  {
    q: "Can lecturers use it?",
    a: "Yes. Lecturers and mentors can join projects via single-use 7-day invite links to follow progress and give feedback.",
  },
];

const CHESS_INIT_PIECES: Record<number, { glyph: string; white: boolean }> = {
  0: { glyph: "♜", white: false },
  1: { glyph: "♞", white: false },
  2: { glyph: "♝", white: false },
  3: { glyph: "♛", white: false },
  4: { glyph: "♚", white: false },
  5: { glyph: "♝", white: false },
  6: { glyph: "♞", white: false },
  7: { glyph: "♜", white: false },
  8: { glyph: "♟", white: false },
  9: { glyph: "♟", white: false },
  10: { glyph: "♟", white: false },
  11: { glyph: "♟", white: false },
  12: { glyph: "♟", white: false },
  13: { glyph: "♟", white: false },
  14: { glyph: "♟", white: false },
  15: { glyph: "♟", white: false },
  48: { glyph: "♙", white: true },
  49: { glyph: "♙", white: true },
  50: { glyph: "♙", white: true },
  51: { glyph: "♙", white: true },
  52: { glyph: "♙", white: true },
  53: { glyph: "♙", white: true },
  54: { glyph: "♙", white: true },
  55: { glyph: "♙", white: true },
  56: { glyph: "♖", white: true },
  57: { glyph: "♘", white: true },
  58: { glyph: "♗", white: true },
  59: { glyph: "♕", white: true },
  60: { glyph: "♔", white: true },
  61: { glyph: "♗", white: true },
  62: { glyph: "♘", white: true },
  63: { glyph: "♖", white: true },
};

const UNI_TILE_COLORS = [
  "bg-[#333D5C] text-white",
  "bg-[#2F6B4E] text-white",
  "bg-[#2C5C64] text-white",
  "bg-[#4B3A6B] text-white",
  "bg-[#7A4928] text-white",
  "bg-[#43542C] text-white",
];

function uAbbr(name: string, short?: string): string {
  const clean = (short ?? "").replace(/[^A-Za-z]/g, "");
  if (clean && clean.length <= 5) return clean;
  return (
    name
      .split(/[\s\-–]+/)
      .filter((w) => w && !/^(of|and|the|for|&|in)$/i.test(w))
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 4) || "U"
  );
}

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
  const [slide, setSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const [activeFeat, setActiveFeat] = useState(0);
  const [uniGroup, setUniGroup] = useState<"" | InstitutionGroup | "state">("");
  const [uniQuery, setUniQuery] = useState("");

  useEffect(() => {
    if (
      paused ||
      typeof window === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setSlide((s) => (s + 1) % HERO_SLIDES.length);
    }, 7000);
    return () => window.clearInterval(id);
  }, [paused]);

  const stateUniCount = useMemo(
    () =>
      SL_INSTITUTIONS.filter((x) => x.group === "state" || x.group === "public")
        .length,
    [],
  );

  const marqueeRows = useMemo(() => {
    const withShort = SL_INSTITUTIONS.filter((x) => x.shortName);
    return [
      withShort.filter((_, i) => i % 2 === 0),
      withShort.filter((_, i) => i % 2 === 1),
    ];
  }, []);

  const filteredUnis = useMemo(() => {
    const q = uniQuery.trim().toLowerCase();
    return SL_INSTITUTIONS.filter((x) => {
      const groupMatch =
        !uniGroup ||
        x.group === uniGroup ||
        (uniGroup === "state" && x.group === "public");
      const queryMatch =
        !q || `${x.name} ${x.shortName} ${x.district}`.toLowerCase().includes(q);
      return groupMatch && queryMatch;
    });
  }, [uniGroup, uniQuery]);

  const currentSlide = HERO_SLIDES[slide] ?? HERO_SLIDES[0]!;
  const currentFeat = FEATURES[activeFeat] ?? FEATURES[0]!;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_90%,transparent)] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1240px] items-center gap-3 px-4 py-3 sm:px-6">
          <Logo variant="responsive" size="md" href="/" />
          <nav
            aria-label="Primary landing navigation"
            className="ml-4 hidden items-center gap-5 lg:flex"
          >
            <a href="#lf" className="text-[14.5px] font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
              Features
            </a>
            <a href="#lu" className="text-[14.5px] font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
              Universities
            </a>
            <a href="#lh" className="text-[14.5px] font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
              How it works
            </a>
            <Link href="/events" className="text-[14.5px] font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
              Events
            </Link>
            <Link href="/gpa-calculator" className="text-[14.5px] font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
              GPA calculator
            </Link>
            <Link href="/play" className="text-[14.5px] font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
              Chess
            </Link>
            <a href="#lq" className="text-[14.5px] font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
              FAQ
            </a>
          </nav>

          <div className="ml-auto flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface)] text-[var(--text)] transition-colors hover:bg-[var(--mint-bg)] cursor-pointer"
            >
              {theme === "dark" ? (
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                  <circle cx="10" cy="10" r="3.6" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M10 2.5v1.8M10 15.7v1.8M2.5 10h1.8M15.7 10h1.8M4.7 4.7l1.3 1.3M14 14l1.3 1.3M15.3 4.7 14 6M6 14l-1.3 1.3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              ) : (
                <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="h-4 w-4">
                  <path d="M15.8 12.9A6.5 6.5 0 0 1 7.1 4.2a6.6 6.6 0 1 0 8.7 8.7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
                </svg>
              )}
            </button>
            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="inline-flex min-h-[42px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill,var(--accent))] px-4.5 text-[14.5px] font-extrabold text-[var(--on-accent-fill,var(--on-accent))] no-underline hover:bg-[var(--accent-hover)]"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden min-h-[42px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-4 text-[14.5px] font-bold text-[var(--text)] no-underline hover:bg-[var(--mint-bg)] sm:inline-flex"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex min-h-[42px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill,var(--accent))] px-4.5 text-[14.5px] font-extrabold text-[var(--on-accent-fill,var(--on-accent))] no-underline hover:bg-[var(--accent-hover)]"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Photo Carousel (UniDesk-standalone landing v2 .lh2) */}
      <section
        aria-roledescription="carousel"
        aria-label="UniDesk highlights"
        tabIndex={0}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setSlide((s) => (s + 1) % HERO_SLIDES.length);
          if (e.key === "ArrowLeft")
            setSlide((s) => (s - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
        }}
        className={`relative mx-2 mt-2 overflow-hidden rounded-[34px] bg-[#111113] text-white sm:mx-4 ${
          paused ? "hero-paused" : ""
        }`}
      >
        <div className="relative min-h-[540px] sm:min-h-[620px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={currentSlide.img}
            src={currentSlide.img}
            alt=""
            style={{ objectPosition: currentSlide.pos }}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(90deg, rgba(8,8,12,0.86) 0%, rgba(8,8,12,0.56) 48%, rgba(8,8,12,0.10) 84%), linear-gradient(0deg, rgba(8,8,12,0.80) 0%, rgba(8,8,12,0) 48%)",
            }}
          />

          <div className="relative z-10 flex min-h-[540px] flex-col justify-between p-6 sm:min-h-[620px] sm:p-14">
            <div className="flex flex-wrap items-start justify-between gap-6">
              <div key={slide} className="hero-slide-enter max-w-[700px]">
                <span className="inline-flex h-[34px] items-center gap-2 rounded-full border border-white/22 bg-white/16 px-3.5 text-[13px] font-semibold text-white backdrop-blur-md">
                  {currentSlide.tag}
                </span>
                {slide === 0 ? (
                  <h1 className="mt-4 text-[38px] font-normal leading-[1.03] tracking-[-0.045em] text-white sm:text-[68px]">
                    {currentSlide.hPre}
                    <strong className="font-extrabold text-white">
                      {currentSlide.hHighlight}
                    </strong>
                    {currentSlide.hPost}
                  </h1>
                ) : (
                  <h2 className="mt-4 text-[36px] font-normal leading-[1.04] tracking-[-0.045em] text-white sm:text-[62px]">
                    {currentSlide.hPre}
                    <strong className="font-extrabold text-white">
                      {currentSlide.hHighlight}
                    </strong>
                    {currentSlide.hPost}
                  </h2>
                )}
                <p className="mt-4 max-w-[540px] text-[15.5px] leading-relaxed text-[#E1E2E8] sm:text-[18px]">
                  {currentSlide.p}
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href={currentSlide.ctaHref}
                    className="inline-flex h-[52px] items-center justify-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-[#111113] no-underline transition-transform hover:-translate-y-0.5"
                  >
                    {currentSlide.ctaLabel} &gt;
                  </Link>
                  {currentSlide.secondaryLabel && currentSlide.secondaryHref && (
                    <Link
                      href={currentSlide.secondaryHref}
                      className="inline-flex h-[52px] items-center justify-center rounded-full border border-white/30 bg-white/14 px-6 text-[15px] font-semibold text-white no-underline backdrop-blur-md transition-transform hover:-translate-y-0.5 hover:bg-white/22"
                    >
                      {currentSlide.secondaryLabel}
                    </Link>
                  )}
                </div>
              </div>

              {/* Floating university count card (.lh-card) */}
              <div
                aria-hidden="true"
                className="hidden w-[236px] rounded-[24px] border border-white/22 bg-white/14 p-5 text-white backdrop-blur-lg lg:block"
              >
                <b className="block text-[42px] font-semibold leading-none tracking-[-0.04em]">
                  {SL_INSTITUTIONS.length}+
                </b>
                <span className="mt-1.5 block text-[13px] text-[#E8E9EE]">
                  universities, campuses &amp; institutes
                </span>
                <div className="mt-3 flex -space-x-2">
                  {["UoM", "USJ", "UoC", "UoP", "SLIIT", "NSBM"].map((abbr, idx) => (
                    <span
                      key={abbr}
                      className={`inline-grid h-10 w-10 place-items-center rounded-full text-[10.5px] font-extrabold shadow-[0_0_0_2px_rgba(20,20,24,0.55)] ${
                        UNI_TILE_COLORS[idx % UNI_TILE_COLORS.length]
                      }`}
                    >
                      {abbr}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom slide tabs + arrows */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-5" role="tablist">
                {HERO_SLIDES.map((s, idx) => {
                  const active = idx === slide;
                  return (
                    <button
                      key={s.short}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSlide(idx)}
                      className={`cursor-pointer rounded-[12px] px-2.5 py-2 text-left transition-colors ${
                        active ? "bg-white/15 text-white" : "bg-white/5 text-white/70 hover:bg-white/10"
                      }`}
                    >
                      <span className="block truncate text-[12.5px] font-bold">{s.short}</span>
                      <span className="mt-1.5 block h-1 w-full overflow-hidden rounded-full bg-white/20">
                        <span
                          className={`block h-full bg-[var(--accent-fill,var(--accent))] ${
                            active
                              ? "hero-progress-bar w-full"
                              : idx < slide
                                ? "w-full"
                                : "w-0"
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Previous slide"
                  onClick={() =>
                    setSlide((s) => (s - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)
                  }
                  className="inline-grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/30 bg-white/10 text-white hover:bg-white/20"
                >
                  ‹
                </button>
                <button
                  type="button"
                  aria-label="Next slide"
                  onClick={() => setSlide((s) => (s + 1) % HERO_SLIDES.length)}
                  className="inline-grid h-10 w-10 cursor-pointer place-items-center rounded-full border border-white/30 bg-white/10 text-white hover:bg-white/20"
                >
                  ›
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Count-up Stats Strip */}
      <section className="mx-auto mt-6 grid max-w-[1200px] grid-cols-2 gap-3 px-4 sm:grid-cols-5 sm:px-6">
        <div className="rounded-[20px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-4">
          <b className="block text-[28px] font-extrabold leading-tight">
            <CountUpNumber target={stateUniCount} />
          </b>
          <span className="text-[13px] font-semibold text-[var(--text-muted)]">state universities</span>
        </div>
        <div className="rounded-[20px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-4">
          <b className="block text-[28px] font-extrabold leading-tight">
            <CountUpNumber target={SL_INSTITUTIONS.length} suffix="+" />
          </b>
          <span className="text-[13px] font-semibold text-[var(--text-muted)]">campuses &amp; institutes</span>
        </div>
        <div className="rounded-[20px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-4">
          <b className="block text-[28px] font-extrabold leading-tight">
            <CountUpNumber target={SL_DISTRICTS.length} />
          </b>
          <span className="text-[13px] font-semibold text-[var(--text-muted)]">districts covered</span>
        </div>
        <div className="rounded-[20px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-4">
          <b className="block text-[28px] font-extrabold leading-tight">
            <CountUpNumber target={12} />
          </b>
          <span className="text-[13px] font-semibold text-[var(--text-muted)]">
            {liveStats.publishedVacancies > 0
              ? `${liveStats.publishedVacancies} live roles · tools in one app`
              : "tools in one app"}
          </span>
        </div>
        <div className="col-span-2 rounded-[20px] border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill,var(--accent))] p-4 text-[var(--on-accent-fill,var(--on-accent))] sm:col-span-1">
          <b className="block text-[28px] font-extrabold leading-tight">Free</b>
          <span className="text-[13px] font-bold">to join</span>
        </div>
      </section>

      {/* Interactive Feature Explorer */}
      <section id="lf" className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <div className="mb-6">
          <h2 className="text-[28px] font-extrabold tracking-tight sm:text-[38px]">
            Everything a student needs, <span className="underline decoration-[var(--accent)] decoration-4 underline-offset-4">in one place</span>
          </h2>
          <p className="mt-2 text-[16px] text-[var(--text-muted)]">
            Pick a feature to see what it does.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <div className="flex flex-col gap-2" role="tablist">
            {FEATURES.map((f, idx) => {
              const on = idx === activeFeat;
              return (
                <button
                  key={f.t}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setActiveFeat(idx)}
                  className={`flex cursor-pointer items-center gap-3 rounded-[18px] border-[1.5px] p-3.5 text-left transition-all ${
                    on
                      ? "border-[var(--edge)] bg-[var(--surface)] shadow-[0_4px_0_var(--edge)]"
                      : "border-transparent bg-[var(--surface-2)] hover:border-[var(--border)]"
                  }`}
                >
                  <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-[12px] border-[1.5px] border-[var(--edge)] text-[14px] font-extrabold ${f.badgeColor}`}>
                    {idx + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-[15px] font-extrabold">{f.t}</b>
                    <small className="block truncate text-[13px] text-[var(--text-muted)]">
                      {f.s}
                    </small>
                  </span>
                  <span aria-hidden="true" className="text-[var(--text-muted)]">→</span>
                </button>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)]">
            {currentFeat.img && (
              <div className="relative h-56 border-b-[1.5px] border-[var(--edge)] sm:h-64">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentFeat.img}
                  alt=""
                  style={{ objectPosition: currentFeat.pos ?? "center" }}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="p-6 sm:p-8">
              <span className={`inline-flex rounded-full border border-[var(--edge)] px-3 py-0.5 text-[12.5px] font-bold ${currentFeat.badgeColor}`}>
                {currentFeat.s}
              </span>
              <h3 className="mt-3 text-[24px] font-extrabold tracking-tight">{currentFeat.t}</h3>
              <ul className="mt-4 grid gap-2.5 text-[15px]">
                {currentFeat.pts.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <span className="mt-0.5 inline-grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[var(--edge)] bg-[var(--mint)] text-[11px] font-extrabold text-[#101010]">
                      ✓
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={currentFeat.ctaHref}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill,var(--accent))] px-6 text-[15px] font-extrabold text-[var(--on-accent-fill,var(--on-accent))] no-underline hover:bg-[var(--accent-hover)]"
              >
                {currentFeat.ctaLabel} →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Scan it now, sign up later (Split photo section with lab-coats.jpg) */}
      <section className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
        <div className="grid items-center gap-8 rounded-[28px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-6 sm:p-10 lg:grid-cols-2">
          <div>
            <span className="inline-flex rounded-full border-[1.5px] border-[#101010] bg-[var(--sun)] px-3.5 py-1 text-[12.5px] font-extrabold text-[#101010]">
              No sign-up needed
            </span>
            <h2 className="mt-3 text-[28px] font-extrabold leading-tight tracking-tight sm:text-[36px]">
              Scan it now, sign up later
            </h2>
            <p className="mt-3 text-[16px] text-[var(--text-muted)]">
              Open the scanner on your phone, photograph your lab sheet and get a clean PDF in seconds. Scanning, PDF tools, and the GPA calculator work right in your browser.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/pdf-tools"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill,var(--accent))] px-6 text-[15.5px] font-extrabold text-[var(--on-accent-fill,var(--on-accent))] no-underline hover:bg-[var(--accent-hover)]"
              >
                Open the scanner
              </Link>
              <Link
                href="/resources"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-5 text-[15px] font-bold text-[var(--text)] no-underline hover:bg-[var(--mint-bg)]"
              >
                Browse lab gear
              </Link>
            </div>
          </div>

          <figure className="relative overflow-hidden rounded-[22px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/lab-coats.jpg"
              alt="Sri Lankan university science students in lab coats"
              className="h-64 w-full object-cover sm:h-72"
            />
            <figcaption className="grid gap-2 border-t-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-4 text-[14px] font-semibold sm:grid-cols-2">
              {[
                "Automatic page edge detection",
                "Manual corner adjustment",
                "Merge, split, compress, watermark",
                "Files never leave your device",
              ].map((item) => (
                <span key={item} className="flex items-center gap-2">
                  <span className="inline-grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[var(--edge)] bg-[var(--mint)] text-[11px] font-extrabold text-[#101010]">
                    ✓
                  </span>
                  <span>{item}</span>
                </span>
              ))}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* How projects work (CalmCove .ud-deck stacked cards) */}
      <section id="lh" className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <h2 className="mb-6 text-[28px] font-extrabold tracking-tight sm:text-[36px]">
          How projects work on UniDesk
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              title: "Create a project",
              desc: "Name it, set the deadline and budget. You get a team code and a mentor invite link.",
              variant: "",
            },
            {
              title: "Bring your team in",
              desc: "Send the link on WhatsApp or read out the code. Lecturers join with read-only or scoped access.",
              variant: "mint",
            },
            {
              title: "Ship it together",
              desc: "Move tasks across the board, log expenses, hit milestones and track your timeline.",
              variant: "peach",
            },
          ].map((step, i) => (
            <div key={step.title} className={`ud-deck ${step.variant}`}>
              <div className="h-full rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6">
                <b className="mb-3 inline-grid h-10 w-10 place-items-center rounded-[12px] border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill,var(--accent))] text-[17px] font-extrabold text-[var(--on-accent-fill,var(--on-accent))]">
                  {i + 1}
                </b>
                <h3 className="text-[18px] font-extrabold">{step.title}</h3>
                <p className="mt-2 text-[15px] text-[var(--text-muted)]">{step.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Live Previews: Events & Career Hub */}
      {(topEvents.length > 0 || topVacancies.length > 0) && (
        <section className="mx-auto max-w-[1200px] px-4 py-4 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {topVacancies.length > 0 && (
              <div className="rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="text-[20px] font-extrabold">Latest Career Hub roles</h2>
                  <Link href="/career-hub" className="text-[14px] font-extrabold text-[var(--accent-text)] no-underline hover:underline">
                    View all →
                  </Link>
                </div>
                <div className="grid gap-3">
                  {topVacancies.slice(0, 3).map((v) => (
                    <Link
                      key={v.id}
                      href={`/career-hub/${v.id}`}
                      className="flex items-center justify-between gap-3 rounded-[16px] border-[1.5px] border-[var(--border)] bg-[var(--surface-2)] p-3.5 text-[var(--text)] no-underline hover:border-[var(--edge)]"
                    >
                      <div className="min-w-0">
                        <b className="block truncate text-[15px] font-bold">{v.title}</b>
                        <span className="text-[13px] text-[var(--text-muted)]">
                          {v.company} · {v.type}
                        </span>
                      </div>
                      <span className="shrink-0 rounded-full border border-[var(--edge)] bg-[var(--surface)] px-2.5 py-0.5 text-[12px] font-bold">
                        {v.deadline ?? "Open"}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {topEvents.length > 0 && (
              <div className="rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <h2 className="text-[20px] font-extrabold">Upcoming campus events</h2>
                  <Link href="/events" className="text-[14px] font-extrabold text-[var(--accent-text)] no-underline hover:underline">
                    View all →
                  </Link>
                </div>
                <div className="grid gap-3">
                  {topEvents.slice(0, 3).map((ev) => (
                    <Link
                      key={ev.id}
                      href={`/e/${ev.id}`}
                      className="flex items-center justify-between gap-3 rounded-[16px] border-[1.5px] border-[var(--border)] bg-[var(--surface-2)] p-3.5 text-[var(--text)] no-underline hover:border-[var(--edge)]"
                    >
                      <div className="min-w-0">
                        <b className="block truncate text-[15px] font-bold">{ev.title}</b>
                        <span className="text-[13px] text-[var(--text-muted)]">
                          {ev.university || "All campuses"} · {ev.seatsLeft} seats left
                        </span>
                      </div>
                      <span className="shrink-0 rounded-full border border-[var(--edge)] bg-[var(--mint-bg)] px-2.5 py-0.5 text-[12px] font-bold text-[var(--mint-ink)]">
                        {ev.ticketPriceLkr === 0 ? "Free" : `LKR ${ev.ticketPriceLkr}`}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Chess Showcase Band */}
      <section className="mx-auto mt-10 max-w-[1200px] px-4 sm:px-6">
        <div className="grid items-center gap-8 rounded-[28px] border-[1.5px] border-[#101010] bg-[#1C1C1F] p-6 text-[#F4F1EA] sm:p-12 lg:grid-cols-[1fr_320px]">
          <div>
            <h2 className="text-[30px] font-extrabold tracking-tight sm:text-[40px]">
              Study break?
            </h2>
            <p className="mt-3 max-w-[34ch] text-[17px] text-[#C9C4BA]">
              Play live chess against students from any campus, challenge the practice bot, or pass and play with friends.
            </p>
            <Link
              href="/play"
              className="mt-6 inline-flex min-h-[50px] items-center justify-center rounded-full border-[1.5px] border-[#101010] bg-[var(--sun)] px-7 text-[16px] font-extrabold text-[#101010] no-underline shadow-[0_3px_0_#101010] hover:bg-[#F8D06E]"
            >
              ♞ Play now
            </Link>
          </div>

          <div className="mx-auto grid w-full max-w-[300px] grid-cols-8 overflow-hidden rounded-[16px] border-2 border-[#101010] shadow-[0_14px_30px_rgba(0,0,0,0.4)]">
            {Array.from({ length: 64 }, (_, i) => {
              const r = i >> 3;
              const c = i & 7;
              const dark = (r + c) % 2 === 1;
              const piece = CHESS_INIT_PIECES[i];
              return (
                <div
                  key={i}
                  className={`grid aspect-square place-items-center text-[18px] leading-none sm:text-[20px] ${
                    dark ? "bg-[#8E8BD3]" : "bg-[#F3EFE4]"
                  }`}
                >
                  {piece && (
                    <span className={piece.white ? "text-[#1C1C1F]" : "text-[#101010]"}>
                      {piece.glyph}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Sri Lankan Universities Directory */}
      <section id="lu" className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6">
        <h2 className="text-[28px] font-extrabold tracking-tight sm:text-[36px]">
          Built for Sri Lankan universities &amp; institutes
        </h2>
        <p className="mt-2 text-[16px] text-[var(--text-muted)]">
          {stateUniCount} state universities, {SL_INSTITUTIONS.length - stateUniCount} more campuses, institutes and professional bodies, and all {SL_DISTRICTS.length} districts.
        </p>

        {/* Marquee */}
        <div className="uni-marquee-wrap uni-marquee-mask my-6 grid gap-3 overflow-hidden" aria-hidden="true">
          {marqueeRows.map((row, rIdx) => (
            <div
              key={rIdx}
              className={rIdx === 0 ? "uni-marquee-track" : "uni-marquee-track-rev"}
            >
              {[...row, ...row].map((u, idx) => (
                <span
                  key={`${u.name}-${idx}`}
                  className="inline-flex items-center gap-2.5 rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-3.5 py-1.5 text-[13.5px] font-bold whitespace-nowrap"
                >
                  <span
                    className={`grid h-7 w-7 place-items-center rounded-full text-[10px] font-extrabold ${
                      UNI_TILE_COLORS[idx % UNI_TILE_COLORS.length]
                    }`}
                  >
                    {uAbbr(u.name, u.shortName)}
                  </span>
                  <span>{u.name}</span>
                </span>
              ))}
            </div>
          ))}
        </div>

        {/* Search + Filter */}
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            value={uniQuery}
            onChange={(e) => setUniQuery(e.target.value)}
            placeholder="Find your university or institute"
            aria-label="Find your university or institute"
            className="min-h-[44px] w-full rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-4 text-[15px] font-semibold sm:max-w-[340px]"
          />
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["", "All"],
                ["state", "State universities"],
                ["priv", "Private"],
                ["inst", "Institutes"],
                ["prof", "Professional bodies"],
              ] as const
            ).map(([key, label]) => {
              const active = uniGroup === key;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setUniGroup(key)}
                  className={`min-h-[38px] cursor-pointer rounded-full border-[1.5px] px-4 text-[13.5px] font-bold transition-colors ${
                    active
                      ? "border-[var(--edge)] bg-[var(--mint)] text-[#101010]"
                      : "border-[var(--edge)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)]"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {filteredUnis.slice(0, 16).map((u, idx) => (
            <div
              key={u.name}
              className="flex items-center gap-3 rounded-[18px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-3.5"
            >
              <span
                className={`grid h-10 w-10 shrink-0 place-items-center rounded-[12px] text-[11px] font-extrabold ${
                  UNI_TILE_COLORS[idx % UNI_TILE_COLORS.length]
                }`}
              >
                {uAbbr(u.name, u.shortName)}
              </span>
              <div className="min-w-0">
                <b className="line-clamp-2 text-[14px] font-bold leading-snug">{u.name}</b>
                <small className="text-[12px] text-[var(--text-muted)]">
                  {[SL_GROUP_LABELS[u.group], u.district].filter(Boolean).join(" · ")}
                </small>
              </div>
            </div>
          ))}
        </div>
        {filteredUnis.length > 16 && (
          <div className="mt-4">
            <Link
              href="/universities"
              className="inline-flex min-h-[40px] items-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface)] px-4 text-[14px] font-bold text-[var(--text)] no-underline hover:bg-[var(--mint-bg)]"
            >
              Browse all {filteredUnis.length} institutions →
            </Link>
          </div>
        )}
      </section>

      {/* FAQ */}
      <section id="lq" className="mx-auto max-w-[820px] px-4 py-8 sm:px-6">
        <h2 className="mb-5 text-[28px] font-extrabold tracking-tight sm:text-[36px]">
          Questions
        </h2>
        <div className="grid gap-3">
          {FAQ_ITEMS.map((item) => (
            <details
              key={item.q}
              className="rounded-[18px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-4"
            >
              <summary className="cursor-pointer list-none text-[16px] font-extrabold">
                {item.q}
              </summary>
              <p className="mt-2.5 text-[15px] text-[var(--text-muted)]">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Final Photo CTA Band */}
      <section className="mx-auto mt-8 max-w-[1200px] px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[28px] border-[1.5px] border-[var(--edge)] bg-[#101014] px-6 py-14 text-center text-white sm:px-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/graduation.jpg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-center opacity-45"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[#0F1014]/65"
          />
          <div className="relative z-10 mx-auto max-w-[600px]">
            <span className="inline-flex rounded-full border border-white/25 bg-white/10 px-3.5 py-1 text-[13px] font-bold">
              From first lecture to convocation
            </span>
            <h2 className="mt-4 text-[30px] font-extrabold tracking-tight sm:text-[42px]">
              Bring your uni life to <span className="text-[var(--accent)]">UniDesk</span>
            </h2>
            <p className="mt-3 text-[16px] text-white/85">
              Free for every student in Sri Lanka. Set up in under a minute.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/signup"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border-[1.5px] border-[#101010] bg-[var(--accent-fill,var(--accent))] px-6 text-[15.5px] font-extrabold text-[var(--on-accent-fill,var(--on-accent))] no-underline hover:bg-[var(--accent-hover)]"
              >
                Create free account
              </Link>
              <Link
                href="/events"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-white/35 bg-white/12 px-5 text-[15px] font-bold text-white no-underline backdrop-blur-md hover:bg-white/20"
              >
                Browse events
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mx-auto mt-12 flex max-w-[1240px] flex-wrap items-center gap-4 border-t border-[var(--border)] px-4 py-6 text-[14px] text-[var(--text-muted)] sm:px-6">
        <Logo variant="responsive" size="sm" href="/" />
        <span>Made for Sri Lankan university students</span>
        <span className="flex-1" />
        <Link href="/about" className="font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
          About
        </Link>
        <Link href="/privacy" className="font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
          Privacy
        </Link>
        <Link href="/terms" className="font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
          Terms
        </Link>
        <Link href="/events" className="font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
          Events
        </Link>
        <Link href="/gpa-calculator" className="font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
          GPA calculator
        </Link>
        <Link href="/pdf-tools" className="font-bold text-[var(--text-muted)] no-underline hover:text-[var(--text)]">
          Scanner
        </Link>
      </footer>
    </div>
  );
}
