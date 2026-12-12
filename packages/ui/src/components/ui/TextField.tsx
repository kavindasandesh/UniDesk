import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

export interface TextFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label: string;
  helperText?: ReactNode;
  error?: string;
  mono?: boolean;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    {
      label,
      helperText,
      error,
      mono = false,
      id,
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
      <div className="flex flex-col gap-2">
        <label
          htmlFor={inputId}
          className="text-[14px] font-medium leading-snug text-[var(--text)]"
        >
          {label}
        </label>

        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={ariaDescribedBy}
          className={`min-h-[44px] w-full rounded-[8px] bg-[var(--surface-2)] px-3 py-2.5 text-[16px] leading-normal text-[var(--text)] placeholder:text-[var(--text-muted)] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
            error
              ? "border border-[var(--danger)]"
              : "border border-[var(--border)]"
          } ${mono ? "font-mono" : ""} ${className}`}
          {...rest}
        />

        {helperText && (
          <p
            id={helperId}
            className="text-[14px] leading-snug text-[var(--text-muted)]"
          >
            {helperText}
          </p>
        )}

        {error && (
          <p
            id={errorId}
            className="flex items-start gap-2 text-[14px] leading-snug text-[var(--danger-text)]"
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
