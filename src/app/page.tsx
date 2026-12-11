import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Logo } from "@/components/ui/Logo";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <header className="flex h-[72px] items-center justify-between border-b border-[var(--border)] bg-[var(--bg)] px-6">
        <Logo variant="responsive" size="sm" href="/" />

        <nav aria-label="Account navigation" className="flex items-center gap-3">
          <Link
            href="/login"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-[16px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] bg-[var(--accent)] px-4 py-2.5 text-[16px] font-semibold text-[var(--on-accent)] no-underline transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            Get started
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-[960px] flex-1 flex-col justify-center gap-8 px-6 py-12">
        <div className="flex flex-col items-start gap-4">
          <span className="inline-flex items-center rounded-[999px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-[12px] font-medium text-[var(--text-muted)]">
            Sri Lankan Universities · Career Hub v1
          </span>
          <h1 className="font-[family-name:var(--font-brand)] text-[32px] font-extrabold leading-[1.15] tracking-tight text-[var(--text)] sm:text-[40px]">
            Your whole uni life, on one desk.
          </h1>
          <p className="prose-measure text-[16px] leading-relaxed text-[var(--text-muted)]">
            Browse verified internships and graduate vacancies, track every
            application from saved to offer, and receive closing-date reminders
            before deadlines pass.
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <Link
              href="/signup"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] bg-[var(--accent)] px-6 py-2.5 text-[16px] font-semibold text-[var(--on-accent)] no-underline transition-[filter] duration-150 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              Create free account
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-6 py-2.5 text-[16px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
            >
              Log in with University ID
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card className="flex flex-col gap-2">
            <p className="font-mono text-[12px] text-[var(--text-muted)]">01</p>
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              Internships & training
            </h2>
            <p className="text-[14px] text-[var(--text-muted)]">
              Filter industrial training and graduate roles by faculty and
              closing date.
            </p>
          </Card>
          <Card className="flex flex-col gap-2">
            <p className="font-mono text-[12px] text-[var(--text-muted)]">02</p>
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              Application tracker
            </h2>
            <p className="text-[14px] text-[var(--text-muted)]">
              Keep private notes and track progress across saved, applied,
              interview, and offer stages.
            </p>
          </Card>
          <Card className="flex flex-col gap-2">
            <p className="font-mono text-[12px] text-[var(--text-muted)]">03</p>
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              ID or email login
            </h2>
            <p className="text-[14px] text-[var(--text-muted)]">
              Sign in seamlessly with either your university registration ID or
              campus email.
            </p>
          </Card>
        </div>
      </main>
    </div>
  );
}
