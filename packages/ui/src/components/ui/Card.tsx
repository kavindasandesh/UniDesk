import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  children?: ReactNode;
}

export function Card({
  elevated = false,
  className = "",
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`ud-card rounded-[var(--radius-card)] border-[1.5px] border-[var(--edge)] ${
        elevated ? "bg-[var(--surface-2)]" : "bg-[var(--surface)]"
      } p-5 sm:p-6 ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
