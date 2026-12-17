"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Code2,
  Crown,
  ExternalLink,
  Shield,
  ShieldCheck,
  Star,
  UserPlus,
  X,
} from "lucide-react";
import { LUXURY_EASE } from "@/components/ui/BentoCard";
import {
  StudioDisplayName,
  StudioRoleBadge,
} from "@/components/ui/StudioAnimatedBadges";
import { getRoleMeta } from "@/lib/nss-config";
import {
  getStudioDisplayNameBg,
  getStudioRoleSheet,
} from "@/lib/nss-studio-styles";
import type { PublicStaffMember } from "@/lib/public-portfolio";

export function StaffRoleIcon({
  level,
  className = "h-3.5 w-3.5",
}: {
  level: number;
  className?: string;
}) {
  if (level >= 5) return <Code2 className={className} />;
  if (level === 4) return <Crown className={className} />;
  if (level === 3) return <ShieldCheck className={className} />;
  if (level === 2) return <Star className={className} />;
  return <Shield className={className} />;
}

interface StaffProfileModalProps {
  member: PublicStaffMember | null;
  onClose: () => void;
}

export function StaffProfileModal({ member, onClose }: StaffProfileModalProps) {
  useEffect(() => {
    if (!member) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [member, onClose]);

  const roleMeta = member ? getRoleMeta(member.roleLevel) : null;
  const roleSheet = member ? getStudioRoleSheet(member.roleLevel) : null;
  const dnSpec = member ? getStudioDisplayNameBg(member.dnBgSheet) : null;
  const profileUrl = member
    ? `https://www.roblox.com/users/${member.userId}/profile`
    : "#";

  return (
    <AnimatePresence>
      {member && roleMeta && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/78 backdrop-blur-md"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="nss-staff-modal-name"
            initial={{ opacity: 0, scale: 0.94, y: 18, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.96, y: 12, filter: "blur(4px)" }}
            transition={{ duration: 0.36, ease: LUXURY_EASE }}
            className="nss-bento relative z-10 w-full max-w-[410px] overflow-hidden rounded-[10px] p-6"
          >
            {/* Luxury Role Background Texture */}
            {roleSheet?.cardBg && (
              <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={roleSheet.cardBg}
                  alt=""
                  className="h-full w-full object-cover opacity-28"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--nss-surface)] via-[var(--nss-surface)]/85 to-[var(--nss-surface)]/45" />
              </div>
            )}

            {/* Top Role Specular Line */}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
              style={{
                background: `linear-gradient(90deg, transparent, ${
                  roleSheet?.accentGlow || roleMeta.color
                }, transparent)`,
              }}
            />

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup detail staff"
              className="nss-btn-sheen absolute right-4 top-4 z-20 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[7px] border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] text-[var(--nss-text-muted)] hover:text-[var(--nss-text)]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="relative z-10 flex flex-col items-center text-center">
              <div
                className="relative h-24 w-24 overflow-hidden rounded-[9px] border-2 bg-[var(--nss-inset)] shadow-xl"
                style={{ borderColor: `${roleSheet?.accentGlow || roleMeta.color}85` }}
              >
                {member.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={member.avatarUrl}
                    alt={member.displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-luxury text-2xl font-bold">
                    {member.username.slice(0, 2).toUpperCase()}
                  </div>
                )}
              </div>

              {/* Authentic 12 FPS Studio DisplayName */}
              <div id="nss-staff-modal-name" className="mt-4">
                <StudioDisplayName
                  name={member.displayName}
                  dnBgSheet={member.dnBgSheet}
                  size="modal"
                />
              </div>

              <p className="mt-1 font-mono-num text-xs text-[var(--nss-text-muted)]">
                @{member.username}
              </p>

              {/* Authentic 12 FPS Studio Role Badge */}
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <StudioRoleBadge level={member.roleLevel} height={32} />
                {member.isOnlineInMap && (
                  <span className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#44D298]/40 bg-[#44D298]/15 px-2.5 py-1 text-[11px] font-semibold text-[#44D298]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#44D298]" />
                    Online di Map
                  </span>
                )}
              </div>

              <div className="mt-5 w-full space-y-2 rounded-[8px] nss-inset p-4 text-left text-xs">
                <div className="flex items-center justify-between border-b border-[var(--nss-border)] pb-2.5">
                  <span className="text-[var(--nss-text-muted)]">Roblox User ID</span>
                  <span className="font-mono-num font-semibold">{member.userId}</span>
                </div>
                <div className="flex items-center justify-between border-b border-[var(--nss-border)] pb-2.5">
                  <span className="text-[var(--nss-text-muted)]">Jabatan Map</span>
                  <span
                    className="font-semibold"
                    style={{ color: roleSheet?.mid || roleMeta.color }}
                  >
                    {member.roleName} (Level {member.roleLevel})
                  </span>
                </div>
                {dnSpec && (
                  <div className="flex items-center justify-between border-b border-[var(--nss-border)] pb-2.5">
                    <span className="text-[var(--nss-text-muted)]">Gaya DisplayName</span>
                    <span className="font-medium text-[#EEC05C]">{dnSpec.name}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-[var(--nss-text-muted)]">Status Akun</span>
                  <span className="font-medium">
                    {member.isPermanent
                      ? "Developer Permanen"
                      : member.isOnlineInMap
                      ? "Sedang di Server NSS"
                      : "Terverifikasi di Map"}
                  </span>
                </div>
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-[var(--nss-text-muted)]">
                {roleMeta.summary}
              </p>

              <div className="mt-5 flex w-full flex-col gap-2">
                <a
                  href={profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="nss-btn-sheen inline-flex h-11 w-full items-center justify-center gap-2 rounded-[7px] bg-[var(--nss-accent-btn-bg)] text-xs font-semibold text-[var(--nss-accent-btn-fg)]"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  <span>Add Friend di Roblox</span>
                </a>
                <a
                  href={profileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="nss-btn-sheen inline-flex h-10 w-full items-center justify-center gap-2 rounded-[7px] border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] text-xs font-semibold hover:border-[var(--nss-text-muted)]"
                >
                  <span>Lihat Profil Roblox</span>
                  <ExternalLink className="h-3.5 w-3.5 opacity-70" />
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
