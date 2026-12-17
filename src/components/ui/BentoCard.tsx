"use client";

import React, { useRef } from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";

interface BentoCardProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  interactive?: boolean;
  id?: string;
  bgImage?: string;
  bgOpacity?: number;
  accentColor?: string;
  scrollReveal?: boolean;
}

export const IOS_SPRING = {
  type: "spring" as const,
  stiffness: 360,
  damping: 32,
  mass: 0.9,
};

export const LUXURY_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function BentoCard({
  children,
  className,
  delay = 0,
  interactive = true,
  id,
  bgImage,
  bgOpacity = 0.24,
  accentColor,
  scrollReveal = true,
}: BentoCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty("--mx", `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty("--my", `${e.clientY - rect.top}px`);
  };

  return (
    <motion.div
      id={id}
      ref={cardRef}
      onMouseMove={handleMouseMove}
      initial={{ opacity: 0, y: 24, scale: 0.985, filter: "blur(6px)" }}
      animate={
        scrollReveal
          ? undefined
          : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
      }
      whileInView={
        scrollReveal
          ? { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
          : undefined
      }
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.72, delay, ease: LUXURY_EASE }}
      className={clsx(
        "nss-bento group relative overflow-hidden rounded-[10px]",
        className
      )}
    >
      {/* Optional Curated Luxury Texture / Image Backdrop inside the Card */}
      {bgImage && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={bgImage}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
            style={{ opacity: bgOpacity }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--nss-surface)] via-[var(--nss-surface)]/80 to-[var(--nss-surface)]/45" />
        </div>
      )}

      {/* Subtle Top Specular Hairline Reflection */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px opacity-50 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: accentColor
            ? `linear-gradient(90deg, transparent, ${accentColor}90, transparent)`
            : "linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent)",
        }}
      />

      {/* Cursor-Tracking Luxury Spotlight */}
      {interactive && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: accentColor
              ? `radial-gradient(380px circle at var(--mx, 50%) var(--my, 0%), ${accentColor}1c, transparent 65%)`
              : "radial-gradient(400px circle at var(--mx, 50%) var(--my, 0%), var(--nss-spotlight), transparent 65%)",
          }}
        />
      )}

      <div className="relative z-20 h-full">{children}</div>
    </motion.div>
  );
}
