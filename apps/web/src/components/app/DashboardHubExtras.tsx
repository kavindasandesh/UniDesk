"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card } from "@unidesk/ui/Card";
import { useCareerState } from "@/components/app/CareerStateProvider";
import { useWorkspaceUx } from "@/components/app/WorkspaceUxProvider";
import { getDaysRemaining } from "@/lib/vacancies/dates";

export function DashboardHubExtras() {
  const router = useRouter();
  const { vacancies } = useCareerState();
  const { openSoonModal, isOnWaitlist, openCreateModal } = useWorkspaceUx();

  const [slideIdx, setSlideIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [weeksSpan, setWeeksSpan] = useState<4 | 8 | 12>(8);

  const slides = useMemo(() => {
    const openJobs = vacancies.filter((v) => {
      const d = getDaysRemaining(v.deadline);
      return d === null || d >= 0;
    });
    const nextJob = openJobs[0];

    return [
      nextJob
        ? {
            id: `job-${nextJob.id}`,
            tag: "Internship spotlight",
            title: nextJob.title,
            text: `${nextJob.company}${nextJob.location ? ` · ${nextJob.location}` : ""} · ${nextJob.type}`,
            cta: "View Role",
            action: () => router.push(`/career-hub/${nextJob.id}`),
          }
        : {
            id: "career-default",
            tag: "Career Hub",
            title: "Find your internship or industrial training place",
            text: "Browse roles, track every application from saved to offer, and read CV & interview guides.",
            cta: "Open Career Hub",
            action: () => router.push("/career-hub"),
          },
      {
        id: "projects-slide",
        tag: "Project Manager",
        title: "Plan group and final-year projects together",
        text: "Split Kanban tasks, manage team budgets, hit milestones, and invite your supervising lecturer.",
        cta: "Open Projects",
        action: () => router.push("/projects"),
      },
      {
        id: "events-slide",
        tag: "Uni Events",
        title: "Workshops, hackathons and talks across Sri Lanka",
        text: "Book free or reserved campus tickets with instant check-in codes or host your own club event.",
        cta: "Browse Events",
        action: () => router.push("/events"),
      },
      {
        id: "market-slide",
        tag: "Resource Marketplace",
        title: "Borrow lab gear or share lecture notes & past papers",
        text: "Arduino boards, sensors, calculators, and faculty study material from students near you.",
        cta: "Open Marketplace",
        action: () => router.push("/resources"),
      },
      {
        id: "ai-soon-slide",
        tag: "Coming soon",
        title: "Uni AI Study Companion",
        text: "Summarise lecture notes and plan revision tailored to Sri Lankan university syllabuses.",
        cta: isOnWaitlist("ai") ? "On Waitlist" : "Notify Me",
        action: () => openSoonModal("ai"),
      },
    ];
  }, [vacancies, router, isOnWaitlist, openSoonModal]);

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
        label: start.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
        count,
      };
    });

    const maxCount = Math.max(1, ...buckets.map((b) => b.count));
    return { buckets, maxCount };
  }, [vacancies, weeksSpan]);

  const activeSlide = slides[slideIdx % slides.length]!;

  return (
    <div className="space-y-6">
      {/* Highlights Spotlight Carousel */}
      <section
        aria-roledescription="carousel"
        aria-label="Workspace highlights"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocus={() => setPaused(true)}
        onBlur={() => setPaused(false)}
        className="rounded-[24px] border-[1.5px] border-[var(--edge)] bg-[var(--surface)] p-6 shadow-[0_12px_32px_rgba(16,16,16,0.06)]"
      >
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-bg)] px-3 py-0.5 font-mono text-[12px] font-bold text-[var(--accent-text)]">
              {activeSlide.tag}
            </span>
            <h2 className="text-[22px] font-extrabold text-[var(--text)] sm:text-[24px]">
              {activeSlide.title}
            </h2>
            <p className="text-[15px] text-[var(--text-muted)]">
              {activeSlide.text}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={activeSlide.action}
              className="inline-flex min-h-[44px] items-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill)] px-5 py-2.5 text-[15px] font-bold text-[var(--on-accent-fill)] transition-[filter] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              {activeSlide.cta} →
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-[44px] items-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-4 py-2.5 text-[14px] font-bold text-[var(--text)] hover:bg-[var(--mint-bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              + Quick Create
            </button>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
          <div className="flex items-center gap-1.5">
            {slides.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Go to slide ${idx + 1}`}
                onClick={() => setSlideIdx(idx)}
                className="inline-flex min-h-[44px] min-w-[28px] items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
              >
                <span
                  className={`block h-2 rounded-full transition-all ${
                    idx === slideIdx
                      ? "w-6 bg-[var(--accent)]"
                      : "w-2 bg-[var(--border)]"
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono text-[12px] text-[var(--text-muted)]">
              {slideIdx + 1} / {slides.length}
            </span>
            <button
              type="button"
              aria-label="Previous highlight"
              onClick={() =>
                setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)
              }
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--mint-bg)]"
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Next highlight"
              onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] text-[var(--text)] hover:bg-[var(--mint-bg)]"
            >
              →
            </button>
          </div>
        </div>
      </section>

      {/* Workspace Quick Modules */}
      <section aria-label="Workspace modules" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            title: "Project Manager",
            desc: "Kanban tasks, budgets, milestones, and mentor invites.",
            href: "/projects",
            cta: "Open Projects",
          },
          {
            title: "Resource Marketplace",
            desc: "Borrow lab gear, swap components, and share study notes.",
            href: "/resources",
            cta: "Open Marketplace",
          },
          {
            title: "Uni Events & Tickets",
            desc: "Discover campus events, book tickets, and check in attendees.",
            href: "/events",
            cta: "Browse Events",
          },
          {
            title: "Uni News & Articles",
            desc: "Read campus announcements, tutorials, and community posts.",
            href: "/news",
            cta: "Open News",
          },
        ].map((m) => (
          <Card key={m.href} className="flex flex-col justify-between gap-3 p-5">
            <div className="space-y-1.5">
              <h2 className="text-[17px] font-semibold text-[var(--text)]">{m.title}</h2>
              <p className="text-[14px] text-[var(--text-muted)]">{m.desc}</p>
            </div>
            <Link
              href={m.href}
              className="inline-flex min-h-[44px] items-center text-[14px] font-bold text-[var(--accent-text)] no-underline hover:underline"
            >
              {m.cta} →
            </Link>
          </Card>
        ))}
      </section>

      {/* Weekly Deadlines Chart + Uni Tools Grid */}
      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-[18px] font-semibold text-[var(--text)]">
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
              className="min-h-[44px] rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] px-3.5 font-mono text-[13px] font-bold text-[var(--text)] hover:bg-[var(--mint-bg)]"
            >
              {weeksSpan} weeks ▾
            </button>
          </div>

          <div
            className="grid items-end gap-2 pt-2"
            style={{
              gridTemplateColumns: `repeat(${weeklyBars.buckets.length}, minmax(0, 1fr))`,
              height: "148px",
            }}
          >
            {weeklyBars.buckets.map((b) => {
              const heightPct = Math.round((b.count / weeklyBars.maxCount) * 100);
              return (
                <div
                  key={b.label}
                  className="flex h-full flex-col items-center justify-end gap-1.5"
                >
                  <div className="relative flex w-full flex-1 items-end rounded-[10px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-0.5">
                    {b.count > 0 && (
                      <div
                        style={{ height: `${Math.max(14, heightPct)}%` }}
                        className="flex w-full items-start justify-center rounded-[6px] bg-[var(--accent-fill)] font-mono text-[11px] font-bold text-[var(--on-accent-fill)]"
                      >
                        {b.count}
                      </div>
                    )}
                  </div>
                  <span className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                    {b.label}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="text-[18px] font-semibold text-[var(--text)]">
            Uni Tools
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              href="/studio?tool=scan"
              className="flex min-h-[76px] flex-col justify-between rounded-[16px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3.5 no-underline transition-colors hover:bg-[var(--mint-bg)]"
            >
              <span className="text-[15px] font-bold text-[var(--text)]">
                Scan to PDF
              </span>
              <span className="text-[12px] text-[var(--text-muted)]">
                Camera &amp; PDF Studio
              </span>
            </Link>

            <Link
              href="/gpa"
              className="flex min-h-[76px] flex-col justify-between rounded-[16px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3.5 no-underline transition-colors hover:bg-[var(--mint-bg)]"
            >
              <span className="text-[15px] font-bold text-[var(--text)]">
                GPA Calculator
              </span>
              <span className="text-[12px] text-[var(--text-muted)]">
                UGC 4.0 &amp; 4.2 scales
              </span>
            </Link>

            <Link
              href="/links"
              className="flex min-h-[76px] flex-col justify-between rounded-[16px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3.5 no-underline transition-colors hover:bg-[var(--mint-bg)]"
            >
              <span className="text-[15px] font-bold text-[var(--text)]">
                Saved Links
              </span>
              <span className="text-[12px] text-[var(--text-muted)]">
                Papers, videos &amp; sites
              </span>
            </Link>

            <button
              type="button"
              onClick={() => openSoonModal("tools")}
              className="flex min-h-[76px] flex-col justify-between rounded-[16px] border-[1.5px] border-[var(--edge)] bg-[var(--surface-2)] p-3.5 text-left transition-colors hover:bg-[var(--mint-bg)]"
            >
              <span className="flex items-center justify-between gap-1 text-[15px] font-bold text-[var(--text)]">
                <span>Tools Pack</span>
                <span className="font-mono text-[10px] font-bold text-[var(--accent-text)]">Soon</span>
              </span>
              <span className="text-[12px] text-[var(--text-muted)]">
                {isOnWaitlist("tools") ? "On waitlist" : "Citations & units"}
              </span>
            </button>
          </div>
        </Card>
      </div>

      {/* Chess Quick Strip */}
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="space-y-0.5">
          <h2 className="text-[17px] font-semibold text-[var(--text)]">
            Free time between lectures? Play a quick chess game
          </h2>
          <p className="text-[14px] text-[var(--text-muted)]">
            Challenge students live, climb the campus leaderboard, or practise against the bot.
          </p>
        </div>
        <Link
          href="/play"
          className="inline-flex min-h-[44px] items-center rounded-full border-[1.5px] border-[var(--edge)] bg-[var(--accent-fill)] px-5 py-2 text-[14px] font-bold text-[var(--on-accent-fill)] no-underline transition-[filter] hover:brightness-95"
        >
          Play Chess →
        </Link>
      </Card>
    </div>
  );
}
