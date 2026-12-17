"use client";

import React from "react";
import { clsx } from "clsx";
import { getRoleMeta } from "@/lib/nss-config";
import { useTheme } from "@/components/theme-provider";

export function RoleBadge({
  level,
  size = "sm",
  showLevel = false,
}: {
  level: number;
  size?: "xs" | "sm" | "md";
  showLevel?: boolean;
}) {
  const { isDark } = useTheme();
  const meta = getRoleMeta(level);

  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-lg font-medium tracking-tight border",
        size === "xs" && "px-2 py-0.5 text-[11px]",
        size === "sm" && "px-2.5 py-1 text-xs",
        size === "md" && "px-3 py-1.5 text-xs"
      )}
      style={{
        backgroundColor: isDark ? meta.bgDark : meta.bgLight,
        color: isDark ? meta.color : meta.textLight,
        borderColor: isDark ? `${meta.color}38` : `${meta.color}40`,
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      <span>{meta.name}</span>
      {showLevel && (
        <span className="font-mono-num opacity-75">L{meta.level}</span>
      )}
    </span>
  );
}

export function VipBadge({ tier }: { tier: string }) {
  const { isDark } = useTheme();
  const clean = (tier || "None").toUpperCase();
  if (clean === "NONE" || clean === "") {
    return (
      <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium text-[var(--nss-text-muted)] nss-inset">
        Reguler
      </span>
    );
  }

  const isVvip = clean === "VVIP";
  const color = isVvip ? "#F0C668" : "#5CC6FF";
  return (
    <span
      className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold tracking-wide border"
      style={{
        backgroundColor: isDark
          ? isVvip
            ? "rgba(240,198,104,0.16)"
            : "rgba(92,198,255,0.16)"
          : isVvip
          ? "#FDF3D6"
          : "#DCF2FF",
        color: isDark ? color : isVvip ? "#A27012" : "#0B6CB8",
        borderColor: `${color}45`,
      }}
    >
      {clean}
    </span>
  );
}
