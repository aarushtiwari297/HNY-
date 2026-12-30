"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

interface BotanicalButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost";
  children: ReactNode;
}

export function BotanicalButton({
  variant = "primary",
  className = "",
  children,
  ...props
}: BotanicalButtonProps) {
  if (variant === "primary") {
    return (
      <button type="button" className={`btn-bloom ${className}`.trim()} {...props}>
        <span className="btn-bloom__text">{children}</span>
        <span className="btn-bloom__shine" aria-hidden="true" />
      </button>
    );
  }

  const variantClass = variant === "secondary" ? "btn-secondary" : "btn-subtle btn-subtle--ghost";
  return (
    <button type="button" className={`${variantClass} ${className}`.trim()} {...props}>
      {children}
    </button>
  );
}
