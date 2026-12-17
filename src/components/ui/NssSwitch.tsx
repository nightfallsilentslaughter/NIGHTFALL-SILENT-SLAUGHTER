"use client";

import React from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";

interface NssSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}

/**
 * Signature NSS Rounded-Square Toggle Switch (matches poin-penting.md:
 * Track 42x22 rounded-[6px] + Knob 16x16 rounded-[4px], monochrome theme-synced)
 */
export function NssSwitch({ checked, onChange, disabled, label }: NssSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={clsx(
        "relative inline-flex h-[22px] w-[42px] shrink-0 cursor-pointer items-center rounded-[6px] p-[3px] transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#967DFF]/60",
        disabled && "cursor-not-allowed opacity-45"
      )}
      style={{
        backgroundColor: checked
          ? "var(--nss-switch-track-on)"
          : "var(--nss-switch-track)",
      }}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 520, damping: 34 }}
        className="block h-[16px] w-[16px] rounded-[4px] shadow-xs"
        style={{
          marginLeft: checked ? "auto" : "0px",
          backgroundColor: checked ? "var(--nss-switch-knob)" : "var(--nss-surface)",
        }}
      />
    </button>
  );
}
