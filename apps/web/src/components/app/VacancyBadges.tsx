import { formatDeadlineLabel, getDaysRemaining } from "@/lib/vacancies/dates";

export function getCompanyInitials(company: string): string {
  return (
    company
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "CO"
  );
}

export function DeadlineBadge({ deadline }: { deadline: string | null }) {
  const days = getDaysRemaining(deadline);
  const { label, tone } = formatDeadlineLabel(days);

  const toneClasses =
    tone === "urgent"
      ? "border-[rgba(255,184,77,0.4)] bg-[rgba(255,184,77,0.12)] text-[var(--warning)]"
      : tone === "closed"
        ? "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]"
        : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)]";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[999px] border px-2.5 py-1 font-mono text-[12px] font-medium ${toneClasses}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        className="h-3.5 w-3.5 shrink-0"
      >
        <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
        <path
          d="M8 4.8V8l2.2 1.4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <span>{label}</span>
    </span>
  );
}
