import type { HTMLAttributes } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
}

export function Card({
  elevated = false,
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`rounded-[12px] border border-[var(--border)] ${
        elevated ? "bg-[var(--surface-2)]" : "bg-[var(--surface)]"
      } p-6 ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
