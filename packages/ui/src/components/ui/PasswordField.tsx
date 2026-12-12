"use client";

import {
  forwardRef,
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
} from "react";

export interface PasswordFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "size"> {
  label: string;
  helperText?: ReactNode;
  error?: string;
  showLabel?: string;
  hideLabel?: string;
}

export const PasswordField = forwardRef<HTMLInputElement, PasswordFieldProps>(
  function PasswordField(
    {
      label,
      helperText,
      error,
      showLabel = "Show password",
      hideLabel = "Hide password",
      id,
      disabled,
      className = "",
      "aria-describedby": externalDescribedBy,
      ...rest
    },
    ref,
  ) {
    const [visible, setVisible] = useState(false);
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

        <div className="relative flex items-center">
          <input
            ref={ref}
            id={inputId}
            type={visible ? "text" : "password"}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={ariaDescribedBy}
            className={`min-h-[44px] w-full rounded-[8px] bg-[var(--surface-2)] py-2.5 pr-12 pl-3 text-[16px] leading-normal text-[var(--text)] placeholder:text-[var(--text-muted)] transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
              error
                ? "border border-[var(--danger)]"
                : "border border-[var(--border)]"
            } ${className}`}
            {...rest}
          />

          <button
            type="button"
            disabled={disabled}
            aria-pressed={visible}
            aria-label={visible ? hideLabel : showLabel}
            onClick={() => setVisible((prev) => !prev)}
            className="absolute right-0 inline-flex h-[44px] w-[44px] min-h-[44px] min-w-[44px] items-center justify-center rounded-r-[8px] text-[var(--text-muted)] transition-colors duration-150 cursor-pointer hover:text-[var(--text)] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)]"
          >
            {visible ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
              >
                <path
                  d="M3 3l18 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <path
                  d="M10.58 10.58a2 2 0 0 0 2.83 2.83"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <path
                  d="M9.88 5.09A10.94 10.94 0 0 1 12 4.9c5.2 0 9.27 4.08 10 7.1a11.6 11.6 0 0 1-4.13 5.19M6.61 6.61A11.55 11.55 0 0 0 2 12c.73 3.02 4.8 7.1 10 7.1 1.78 0 3.43-.48 4.88-1.26"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
              >
                <path
                  d="M2 12c.73-3.02 4.8-7.1 10-7.1s9.27 4.08 10 7.1c-.73 3.02-4.8 7.1-10 7.1S2.73 15.02 2 12Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="3"
                  stroke="currentColor"
                  strokeWidth="1.8"
                />
              </svg>
            )}
          </button>
        </div>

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
