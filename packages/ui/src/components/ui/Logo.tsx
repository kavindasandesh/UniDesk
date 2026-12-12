import Link from "next/link";

export type LogoVariant = "lockup" | "responsive" | "icon" | "wordmark";
export type LogoSize = "sm" | "md" | "lg";

export interface LogoProps {
  variant?: LogoVariant;
  size?: LogoSize;
  href?: string;
  ariaLabel?: string;
  className?: string;
}

const SIZE_MAP: Record<
  LogoSize,
  { icon: number; wordmarkHeight: number; wordmarkWidth: number }
> = {
  sm: { icon: 32, wordmarkHeight: 22, wordmarkWidth: 93 },
  md: { icon: 36, wordmarkHeight: 26, wordmarkWidth: 110 },
  lg: { icon: 44, wordmarkHeight: 32, wordmarkWidth: 135 },
};

export function Logo({
  variant = "lockup",
  size = "md",
  href,
  ariaLabel = "UniDesk home",
  className = "",
}: LogoProps) {
  const dims = SIZE_MAP[size];
  const showIcon = variant !== "wordmark";
  const showWordmark = variant !== "icon";

  const content = (
    <>
      {showIcon && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/brand/logo.svg"
          alt={showWordmark || href ? "" : "UniDesk"}
          width={dims.icon}
          height={dims.icon}
          className="block shrink-0 select-none"
          style={{ width: dims.icon, height: dims.icon }}
        />
      )}
      {showWordmark && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/brand/name%20logo.svg"
          alt={href ? "" : "UniDesk"}
          width={dims.wordmarkWidth}
          height={dims.wordmarkHeight}
          className={`${
            variant === "responsive" ? "hidden sm:block" : "block"
          } w-auto shrink-0 select-none`}
          style={{ height: dims.wordmarkHeight }}
        />
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        className={`inline-flex min-h-[44px] min-w-[44px] items-center gap-[10px] rounded-[8px] px-1.5 py-1 no-underline transition-opacity duration-150 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[color:var(--focus)] ${className}`}
      >
        {content}
      </Link>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-[10px] ${className}`}
      aria-label="UniDesk"
    >
      {content}
    </div>
  );
}
