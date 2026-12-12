import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label: ReactNode;
  helperText?: ReactNode;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  function Checkbox(
    {
      label,
      helperText,
      error,
      id,
      disabled,
      className = "",
      "aria-describedby": externalDescribedBy,
      ...rest
    },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const helperId = `${inputId}-helper`;
    const errorId = `${inputId}-error`;

    const describedByParts = [
      externalDescribedBy,
      helperText ? helperId : null,
      error ? errorId : null,
    ].filter(Boolean);

    const ariaDescribedBy =
      describedByParts.length > 0 ? describedByParts.join(" ") : undefined;

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={inputId}
          className={`inline-flex min-h-[44px] items-center gap-3 rounded-[8px] py-2 text-[14px] leading-snug text-[var(--text)] select-none ${
            disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
          }`}
        >
          <span className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center">
            <input
              ref={ref}
              id={inputId}
              type="checkbox"
              disabled={disabled}
              aria-invalid={error ? true : undefined}
              aria-describedby={ariaDescribedBy}
              className={`h-5 w-5 shrink-0 rounded-[4px] bg-[var(--surface-2)] accent-[var(--accent)] transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
                error
                  ? "border border-[var(--danger)]"
                  : "border border-[var(--border)]"
              } ${className}`}
              {...rest}
            />
          </span>
          <span className="pt-0.5">{label}</span>
        </label>

        {helperText && (
          <p
            id={helperId}
            className="pl-14 text-[14px] leading-snug text-[var(--text-muted)]"
          >
            {helperText}
          </p>
        )}

        {error && (
          <p
            id={errorId}
            className="flex items-start gap-2 pl-3 text-[14px] leading-snug text-[var(--danger-text)]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--danger-text)]"
            >
              <circle
                cx="10"
                cy="10"
                r="7.5"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <path
                d="M10 6.25v4.25"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx="10" cy="13.5" r="0.9" fill="currentColor" />
            </svg>
            <span>{error}</span>
          </p>
        )}
      </div>
    );
  },
);
