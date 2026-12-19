export interface FormErrorProps {
  message?: string | null;
  id?: string;
  className?: string;
}

export function FormError({ message, id, className = "" }: FormErrorProps) {
  if (!message) {
    return null;
  }

  return (
    <div
      id={id}
      role="alert"
      className={`flex items-start gap-3 rounded-[8px] border border-[var(--danger)] bg-[var(--danger-bg)] px-4 py-3 text-[14px] leading-snug text-[var(--danger-text)] ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        className="mt-0.5 h-5 w-5 shrink-0 text-[var(--danger-text)]"
      >
        <path
          d="M10 2.5 1.8 16.5a1 1 0 0 0 .86 1.5h14.68a1 1 0 0 0 .86-1.5L10 2.5Z"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path
          d="M10 8v4"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <circle cx="10" cy="14.75" r="0.9" fill="currentColor" />
      </svg>
      <span>{message}</span>
    </div>
  );
}
