"use client";

import React from "react";
import { clsx } from "clsx";

export function RobloxGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}>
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
    "nss-btn-interactive group relative inline-flex cursor-pointer items-center justify-center gap-2.5 overflow-hidden rounded-[8px] font-semibold tracking-tight transition-all duration-200 hover:-translate-y-[1.5px] active:scale-[0.965]",
    "bg-[var(--nss-accent-btn-bg)] text-[var(--nss-accent-btn-fg)] shadow-[0_6px_22px_-6px_rgba(0,0,0,0.55)] hover:shadow-[0_10px_28px_-6px_rgba(150,125,255,0.35)]",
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
        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
      />
      <RobloxGlyph
        className={clsx(
          "transition-transform duration-200 group-hover:rotate-[-6deg] group-hover:scale-105",
          size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"
        )}
      />
      <span className="relative">{label}</span>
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
