/**
 * Computes whole days remaining until deadline relative to today (local midnight).
 * Returns null for rolling vacancies (no deadline).
 */
export function getDaysRemaining(
  deadline: string | null,
  referenceDate: Date = new Date(),
): number | null {
  if (!deadline) {
    return null;
  }

  const [year, month, day] = deadline.split("-").map(Number);
  if (!year || !month || !day) {
    return null;
  }

  const targetUtc = Date.UTC(year, month - 1, day);
  const refUtc = Date.UTC(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  return Math.round((targetUtc - refUtc) / 86_400_000);
}

export function formatDeadlineLabel(daysRemaining: number | null): {
  label: string;
  tone: "rolling" | "closed" | "urgent" | "open";
} {
  if (daysRemaining === null) {
    return { label: "Rolling", tone: "rolling" };
  }
  if (daysRemaining < 0) {
    return { label: "Closed", tone: "closed" };
  }
  if (daysRemaining === 0) {
    return { label: "Closes today", tone: "urgent" };
  }
  if (daysRemaining === 1) {
    return { label: "1 day left", tone: "urgent" };
  }
  if (daysRemaining <= 7) {
    return { label: `${daysRemaining} days left`, tone: "urgent" };
  }
  return { label: `${daysRemaining} days left`, tone: "open" };
}
