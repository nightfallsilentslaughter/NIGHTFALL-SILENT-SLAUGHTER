"use client";

import React from "react";
import { clsx } from "clsx";

export function RobloxGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
      className={className}
    >
      <path d="M5.164 0L.16 18.928 18.836 24 23.84 5.072 5.164 0zm8.747 14.354l-4.265-1.158 1.158-4.265 4.265 1.158-1.158 4.265z" />
    </svg>
  );
}

interface RobloxButtonProps {
  href?: string;
  onClick?: () => void;
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  disabled?: boolean;
}

export function RobloxButton({
  href = "/api/auth/roblox/login",
  onClick,
  label = "Login with Roblox",
  size = "md",
  className,
  disabled,
}: RobloxButtonProps) {
  const classes = clsx(
    "group relative inline-flex items-center justify-center gap-2.5 overflow-hidden rounded-xl font-semibold tracking-tight transition-all duration-200 active:scale-[0.975]",
    "bg-[var(--nss-accent-btn-bg)] text-[var(--nss-accent-btn-fg)] shadow-sm hover:opacity-92",
    size === "sm" && "h-9 px-3.5 text-xs",
    size === "md" && "h-11 px-5 text-sm",
    size === "lg" && "h-12 px-6 text-sm",
    disabled && "pointer-events-none opacity-50",
    className
  );

  const inner = (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent transition-transform duration-700 group-hover:translate-x-full"
      />
      <RobloxGlyph className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
      <span>{label}</span>
    </>
  );

  if (onClick) {
    return (
      <button type="button" onClick={onClick} disabled={disabled} className={classes}>
        {inner}
      </button>
    );
  }

  return (
    <a href={href} className={classes}>
      {inner}
    </a>
  );
}
