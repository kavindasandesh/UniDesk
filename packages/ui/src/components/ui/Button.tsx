import { forwardRef, type ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  loadingText?: string;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--accent-fill,var(--accent))] text-[var(--on-accent-fill,var(--on-accent))] font-bold border-[1.5px] border-[var(--edge)] hover:bg-[var(--accent-hover,var(--accent))]",
  secondary:
    "bg-[var(--surface)] text-[var(--text)] font-bold border-[1.5px] border-[var(--edge)] hover:bg-[var(--mint-bg)]",
  ghost:
    "bg-transparent text-[var(--text)] font-semibold border border-transparent hover:bg-[var(--surface-2)]",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  function Button(
    {
      variant = "primary",
      loading = false,
      loadingText,
      fullWidth = false,
      disabled,
      className = "",
      children,
      type = "button",
      ...rest
    },
    ref,
  ) {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={`ud-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-[var(--radius-pill)] px-4.5 py-2.5 text-[15px] leading-tight transition-[background-color,border-color,transform,opacity] duration-150 active:translate-y-[1px] cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--focus)] ${
          VARIANT_CLASSES[variant]
        } ${fullWidth ? "w-full" : ""} ${className}`}
        {...rest}
      >
        {loading && (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4 shrink-0 animate-spin"
            fill="none"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="currentColor"
              strokeOpacity="0.3"
              strokeWidth="2.5"
            />
            <path
              d="M21 12a9 9 0 0 0-9-9"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        )}
        <span>{loading && loadingText ? loadingText : children}</span>
      </button>
    );
  },
);
