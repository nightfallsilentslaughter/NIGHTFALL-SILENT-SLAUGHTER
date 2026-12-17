"use client";

import React, { useSyncExternalStore } from "react";
import { clsx } from "clsx";
import {
  getStudioDisplayNameBg,
  getStudioRoleSheet,
} from "@/lib/nss-studio-styles";

/**
 * Single shared 12 FPS clock across all animated Role & DisplayName badges on screen
 * (24 frames cycling cleanly at 12 FPS — mirrors Roblox Studio RunService 12 FPS math)
 */
let currentFrame = 0;
let rafId: number | null = null;
const listeners = new Set<() => void>();

function tickLoop(now: number) {
  const next = Math.floor((now / 1000) * 12) % 24;
  if (next !== currentFrame) {
    currentFrame = next;
    listeners.forEach((fn) => fn());
  }
  if (listeners.size > 0) {
    rafId = window.requestAnimationFrame(tickLoop);
  } else {
    rafId = null;
  }
}

function subscribe12Fps(listener: () => void) {
  listeners.add(listener);
  if (typeof window !== "undefined" && rafId === null) {
    rafId = window.requestAnimationFrame(tickLoop);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && rafId !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };
}

function getFrameSnapshot() {
  return currentFrame;
}

function getServerFrameSnapshot() {
  return 0;
}

function useStudioFrame(): number {
  return useSyncExternalStore(
    subscribe12Fps,
    getFrameSnapshot,
    getServerFrameSnapshot
  );
}

function getSpritePosition(frame: number, isFrontLayer: boolean) {
  const col = frame % 3;
  const row = Math.floor(frame / 3) + (isFrontLayer ? 8 : 0);
  const posX = (col / 2) * 100;
  const posY = (row / 15) * 100;
  return `${posX}% ${posY}%`;
}

function fontClassForStudio(font: string): string {
  switch (font) {
    case "Royal":
      return "font-luxury font-bold tracking-[0.02em]";
    case "Rounded":
      return "font-rounded font-bold";
    case "Arcade":
      return "font-arcade font-bold uppercase tracking-[0.06em]";
    case "HeavyItalic":
      return "font-display font-black italic tracking-[0.02em]";
    default:
      return "font-display font-bold";
  }
}

/**
 * 1:1 Web Replica of ReplicatedStorage.ClubTitles.Config.CreateMiniRoleBadge
 * Renders the authentic 12 FPS 2-layer animated Role Badge (DEVELOPER / FOUNDER / MODERATOR / ADMIN / GUARD)
 */
export function StudioRoleBadge({
  level,
  height = 28,
  className,
}: {
  level: number;
  height?: number;
  className?: string;
}) {
  const frame = useStudioFrame();
  const spec = getStudioRoleSheet(level);
  if (!spec) return null;

  const width = Math.round(height * 4);
  const fontSize = Math.max(9, Math.round(height * 0.41));

  return (
    <span
      className={clsx("relative inline-block shrink-0 select-none align-middle", className)}
      style={{ width: `${width}px`, height: `${height}px` }}
      title={`${spec.label} (Level ${spec.level})`}
    >
      {/* Back Animated Sprite Layer (Rows 0–7) */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-10 bg-no-repeat"
        style={{
          backgroundImage: `url(${spec.sheetUrl})`,
          backgroundSize: "300% 1600%",
          backgroundPosition: getSpritePosition(frame, false),
        }}
      />

      {/* Heavy Italic Gradient Label (exact 189/320 & 42/80 anchor from Studio) */}
      <span
        className="pointer-events-none absolute z-20 flex items-center justify-center whitespace-nowrap font-display font-black italic leading-none tracking-[0.04em]"
        style={{
          left: "59.06%",
          top: "52.5%",
          width: "69.375%",
          transform: "translate(-50%, -50%)",
          fontSize: `${fontSize}px`,
        }}
      >
        {/* Crisp dark outline layer */}
        <span
          aria-hidden
          className="absolute inset-0 flex items-center justify-center"
          style={{
            color: spec.outline,
            WebkitTextStroke: `${Math.max(1.8, height * 0.085)}px ${spec.outline}`,
            textShadow: `0 1px 2px ${spec.outline}`,
          }}
        >
          {spec.label}
        </span>
        {/* Vertical 3-stop gradient fill layer */}
        <span
          className="relative bg-clip-text text-transparent"
          style={{
            backgroundImage: `linear-gradient(180deg, ${spec.top} 0%, ${spec.mid} 52%, ${spec.bot} 100%)`,
          }}
        >
          {spec.label}
        </span>
      </span>

      {/* Front Animated Particle Overlay Layer (Rows 8–15) */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 z-30 bg-no-repeat"
        style={{
          backgroundImage: `url(${spec.sheetUrl})`,
          backgroundSize: "300% 1600%",
          backgroundPosition: getSpritePosition(frame, true),
        }}
      />
    </span>
  );
}

/**
 * 1:1 Web Replica of Roblox Studio Animated 12 FPS DisplayName Background
 * Automatically renders the Staff member's equipped dnBgSheet from ClubTitles_v1
 */
export function StudioDisplayName({
  name,
  dnBgSheet,
  size = "card",
  className,
}: {
  name: string;
  dnBgSheet?: string | null;
  size?: "card" | "modal";
  className?: string;
}) {
  const frame = useStudioFrame();
  const spec = getStudioDisplayNameBg(dnBgSheet);

  if (!spec) {
    return (
      <span
        className={clsx(
          "inline-block truncate font-display font-bold tracking-tight",
          size === "modal" ? "text-xl" : "text-[15px]",
          className
        )}
      >
        {name}
      </span>
    );
  }

  const isModal = size === "modal";

  return (
    <span
      className={clsx(
        "relative inline-flex max-w-full items-center justify-center select-none",
        isModal ? "min-h-[34px] px-4 py-1" : "min-h-[24px] px-3 py-0.5",
        className
      )}
      title={`DisplayName Animasi: ${spec.name}`}
    >
      {/* Back Animated DisplayName Sprite Layer (Rows 0–7) */}
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-x-1 inset-y-0 z-10 bg-no-repeat"
        style={{
          backgroundImage: `url(${spec.sheetUrl})`,
          backgroundSize: "300% 1600%",
          backgroundPosition: getSpritePosition(frame, false),
        }}
      />

      {/* Gradient + Stroked DisplayName Text */}
      <span
        className={clsx(
          "relative z-20 truncate leading-none",
          fontClassForStudio(spec.font),
          isModal ? "text-lg" : "text-[13.5px]"
        )}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 truncate"
          style={{
            color: spec.outline,
            WebkitTextStroke: `${isModal ? 2.4 : 2}px ${spec.outline}`,
            textShadow: `0 1px 3px ${spec.outline}`,
          }}
        >
          {name}
        </span>
        <span
          className="relative bg-clip-text text-transparent"
          style={{
            backgroundImage: `linear-gradient(180deg, ${spec.top} 0%, ${spec.mid} 52%, ${spec.bot} 100%)`,
          }}
        >
          {name}
        </span>
      </span>

      {/* Front Animated Overlay Sprite Layer (Rows 8–15) */}
      <span
        aria-hidden
        className="pointer-events-none absolute -inset-x-1 inset-y-0 z-30 bg-no-repeat"
        style={{
          backgroundImage: `url(${spec.sheetUrl})`,
          backgroundSize: "300% 1600%",
          backgroundPosition: getSpritePosition(frame, true),
        }}
      />
    </span>
  );
}
