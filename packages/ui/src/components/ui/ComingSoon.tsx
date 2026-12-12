import Link from "next/link";
import { Card } from "./Card";
import { Logo } from "./Logo";

export interface ComingSoonProps {
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
}

export function ComingSoon({
  title,
  description = "This section is planned for an upcoming UniDesk release. The first launch focuses on Career Hub internships, graduate vacancies, and application tracking.",
  backHref = "/login",
  backLabel = "Back to log in",
}: ComingSoonProps) {
  return (
    <Card className="mx-auto flex w-full max-w-[520px] flex-col items-start gap-4 p-6 sm:p-8">
      <div className="flex w-full items-center justify-between gap-4">
        <Logo variant="icon" size="lg" />
        <span className="inline-flex items-center rounded-[999px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 font-mono text-[12px] font-medium text-[var(--text-muted)]">
          Coming soon
        </span>
      </div>

      <div className="flex flex-col gap-2">
        <h1 className="text-[24px] font-semibold leading-tight text-[var(--text)]">
          {title}
        </h1>
        <p className="prose-measure text-[16px] leading-relaxed text-[var(--text-muted)]">
          {description}
        </p>
      </div>

      <Link
        href={backHref}
        className="mt-2 inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2.5 text-[16px] font-medium text-[var(--text)] no-underline transition-colors duration-150 hover:bg-[#262A34] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
      >
        {backLabel}
      </Link>
    </Card>
  );
}
