"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

export function ThemeToggle() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={isDark ? "Ubah ke Light Mode (Pearl Alabaster)" : "Ubah ke Dark Mode (Matte Charcoal)"}
      aria-label="Toggle theme"
      className="nss-btn-sheen inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[7px] border border-[var(--nss-border)] bg-[var(--nss-surface)] text-[var(--nss-text)] hover:border-[var(--nss-border-strong)]"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
