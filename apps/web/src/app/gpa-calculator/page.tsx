import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@unidesk/ui/Card";
import { Logo } from "@unidesk/ui/Logo";
import { PublicGpaMini } from "@/components/public/PublicGpaMini";

export const metadata: Metadata = {
  title: "Sri Lanka GPA Calculator (UGC 4.0 & 4.2 Scale) — UniDesk",
  description:
    "Free GPA calculator for Sri Lankan university students. Uses the UGC 4.0 grade-point scale and 4.2 scale, shows First Class, Second Upper, Second Lower and Pass thresholds.",
  openGraph: {
    title: "Sri Lanka GPA Calculator (UGC 4.0 & 4.2 Scale) — UniDesk",
    description:
      "Free GPA calculator for Sri Lankan university students with degree class thresholds.",
    type: "website",
  },
};

const UGC_GRADES: ReadonlyArray<readonly [string, string]> = [
  ["A+", "4.0"],
  ["A", "4.0"],
  ["A-", "3.7"],
  ["B+", "3.3"],
  ["B", "3.0"],
  ["B-", "2.7"],
  ["C+", "2.3"],
  ["C", "2.0"],
  ["C-", "1.7"],
  ["D+", "1.3"],
  ["D", "1.0"],
  ["E", "0.0"],
];

const FAQS: ReadonlyArray<readonly [string, string]> = [
  [
    "What GPA is a First Class in Sri Lanka?",
    "At most Sri Lankan universities a cumulative GPA of 3.70 or higher on the 4.0 scale is a First Class. 3.30 to 3.69 is a Second Class (Upper Division), 3.00 to 3.29 a Second Class (Lower Division), and 2.00 to 2.99 a Pass. Check your faculty handbook for degree-specific rules.",
  ],
  [
    "How do I calculate my GPA?",
    "Multiply each course's credits by its grade point (for example 3 credits × 3.7 for an A-), sum those credit points, and divide by the total counted credits.",
  ],
  [
    "What is the difference between the 4.0 and 4.2 GPA scales?",
    "They are identical except for A+. On the UGC 4.0 scale A+ and A both give 4.0; on the 4.2 scale used by some faculties (e.g. University of Moratuwa), A+ gives 4.2 while class thresholds remain 3.70, 3.30, and 3.00.",
  ],
  [
    "What is an E grade worth?",
    "An E carries 0.0 grade points and still counts in your total credits, lowering your GPA until repeated.",
  ],
];

export default function PublicGpaCalculatorPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Logo variant="responsive" size="sm" href="/" />
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 text-[14px] font-medium text-[var(--text)] no-underline"
            >
              Log In
            </Link>
            <Link
              href="/signup"
              className="inline-flex min-h-[44px] items-center rounded-full bg-[var(--accent-fill)] px-4 text-[14px] font-semibold text-[var(--on-accent-fill)] no-underline"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          <div className="space-y-4">
            <h1 className="text-[32px] font-bold tracking-tight text-[var(--text)]">
              Sri Lanka GPA Calculator
            </h1>
            <p className="text-[16px] leading-relaxed text-[var(--text-muted)]">
              Work out your GPA on the UGC 4.0 scale used by Sri Lankan universities or the 4.2
              scale, and see which degree class you are on track for.
            </p>
            <Card className="space-y-2 p-5">
              <h2 className="text-[18px] font-semibold text-[var(--text)]">Formula</h2>
              <p className="text-[15px] text-[var(--text-muted)]">
                GPA = (sum of credits × grade points) ÷ total credits. On the 4.0 scale,{" "}
                <strong className="text-[var(--text)]">3.70 or more is First Class</strong>, 3.30
                Second Upper, 3.00 Second Lower, and 2.00 Pass.
              </p>
            </Card>
          </div>

          <PublicGpaMini />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card className="space-y-3 p-5">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              UGC 4.0 Grade Points
            </h2>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {UGC_GRADES.map(([g, p]) => (
                <div
                  key={g}
                  className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 font-mono text-[14px]"
                >
                  <span className="font-bold text-[var(--text)]">{g}</span>
                  <span className="text-[var(--text-muted)]">{p}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3 p-5">
            <h2 className="text-[18px] font-semibold text-[var(--text)]">
              Degree Classes
            </h2>
            <div className="space-y-2 text-[15px]">
              {[
                ["First Class", "3.70 and above"],
                ["Second Class (Upper Division)", "3.30 – 3.69"],
                ["Second Class (Lower Division)", "3.00 – 3.29"],
                ["Pass", "2.00 – 2.99"],
              ].map(([cls, range]) => (
                <div
                  key={cls}
                  className="flex items-center justify-between rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5"
                >
                  <span className="font-medium text-[var(--text)]">{cls}</span>
                  <span className="font-mono text-[13px] text-[var(--accent)]">{range}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <section className="space-y-3">
          <h2 className="text-[22px] font-bold text-[var(--text)]">
            Frequently Asked Questions
          </h2>
          <div className="space-y-2">
            {FAQS.map(([q, a]) => (
              <details
                key={q}
                className="rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
              >
                <summary className="cursor-pointer text-[16px] font-semibold text-[var(--text)]">
                  {q}
                </summary>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--text-muted)]">
                  {a}
                </p>
              </details>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
