import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";

export interface AuthSplitLayoutProps {
  heading: string;
  subheading: string;
  children: ReactNode;
  footer?: ReactNode;
}

const CAMPUS_HIGHLIGHTS = [
  {
    title: "Verified internships & graduate roles",
    detail:
      "Curated opportunities across engineering, computing, finance, and science faculties.",
  },
  {
    title: "Private application status board",
    detail:
      "Track every role from saved to applied, interview, and offer in one calm workspace.",
  },
  {
    title: "Closing-date email reminders",
    detail:
      "Never miss an industrial training or graduate intake deadline during exam weeks.",
  },
] as const;

export function AuthSplitLayout({
  heading,
  subheading,
  children,
  footer,
}: AuthSplitLayoutProps) {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-[var(--bg)] text-[var(--text)] lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Brand panel: reduced compact banner on 375px mobile, full split showcase on desktop */}
      <aside
        aria-label="About UniDesk"
        className="flex flex-col justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 py-4 sm:px-8 sm:py-6 lg:border-r lg:border-b-0 lg:p-12"
      >
        <div className="flex items-center justify-between gap-4">
          <Logo variant="lockup" size="sm" href="/" />
          <span className="inline-flex items-center rounded-[999px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[12px] font-medium text-[var(--text-muted)]">
            Sri Lanka · v1
          </span>
        </div>

        <p className="mt-2 text-[14px] leading-snug text-[var(--text-muted)] lg:hidden">
          Your whole uni life, on one desk — internships, application tracking,
          and deadline reminders.
        </p>

        <div className="my-12 hidden flex-col gap-6 lg:flex">
          <div className="flex flex-col gap-3">
            <h2 className="font-[family-name:var(--font-brand)] text-[32px] font-extrabold leading-[1.15] tracking-tight text-[var(--text)] xl:text-[40px]">
              Your whole uni life, on one desk.
            </h2>
            <p className="prose-measure text-[16px] leading-relaxed text-[var(--text-muted)]">
              Built for students across Sri Lankan state universities, campuses,
              and institutes — starting with Career Hub so you can find
              internships and stay ahead of every closing date.
            </p>
          </div>

          <ul className="flex flex-col gap-4">
            {CAMPUS_HIGHLIGHTS.map((item) => (
              <li
                key={item.title}
                className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-4"
              >
                <p className="text-[16px] font-semibold text-[var(--text)]">
                  {item.title}
                </p>
                <p className="mt-1 text-[14px] leading-snug text-[var(--text-muted)]">
                  {item.detail}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div className="hidden items-center gap-6 border-t border-[var(--border)] pt-6 lg:flex">
          <div>
            <p className="font-mono text-[24px] font-medium text-[var(--text)]">
              17
            </p>
            <p className="text-[12px] text-[var(--text-muted)]">
              State universities
            </p>
          </div>
          <div className="h-8 w-px bg-[var(--border)]" aria-hidden="true" />
          <div>
            <p className="font-mono text-[24px] font-medium text-[var(--text)]">
              25
            </p>
            <p className="text-[12px] text-[var(--text-muted)]">
              Districts covered
            </p>
          </div>
          <div className="h-8 w-px bg-[var(--border)]" aria-hidden="true" />
          <div>
            <p className="font-mono text-[24px] font-medium text-[var(--text)]">
              Free
            </p>
            <p className="text-[12px] text-[var(--text-muted)]">
              For students
            </p>
          </div>
        </div>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center px-4 py-6 sm:px-8 sm:py-12 lg:p-12">
        <div className="auth-panel-enter w-full max-w-[460px]">
          <Card className="flex flex-col gap-6 p-6 sm:p-8">
            <div className="flex flex-col items-center gap-4 text-center">
              <Logo variant="lockup" size="md" />
              <div className="flex flex-col gap-1">
                <h1 className="text-[24px] font-semibold leading-tight text-[var(--text)]">
                  {heading}
                </h1>
                <p className="text-[16px] leading-snug text-[var(--text-muted)]">
                  {subheading}
                </p>
              </div>
            </div>

            {children}

            {footer && (
              <div className="border-t border-[var(--border)] pt-4 text-center text-[14px] text-[var(--text-muted)]">
                {footer}
              </div>
            )}
          </Card>
        </div>
      </main>
    </div>
  );
}
