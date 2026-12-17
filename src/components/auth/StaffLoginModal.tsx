"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  Search,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { IOS_SPRING } from "@/components/ui/BentoCard";
import { RobloxButton } from "@/components/ui/RobloxButton";
import { RoleBadge } from "@/components/ui/RoleBadge";

interface PreverifyUser {
  userId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  roleLevel: number;
  roleName: string;
  isPermanent?: boolean;
}

interface PreverifyResponse {
  verified: boolean;
  found?: boolean;
  source?: string;
  user?: PreverifyUser;
  message?: string;
  error?: string;
}

interface StaffLoginModalProps {
  open: boolean;
  onClose: () => void;
}

export function StaffLoginModal({ open, onClose }: StaffLoginModalProps) {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PreverifyResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const handleReset = () => {
    setResult(null);
    setErrorMsg(null);
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = query.trim();
    if (clean.length < 2) {
      setErrorMsg("Masukkan Username atau UserId Roblox terlebih dahulu.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const res = await fetch("/api/auth/preverify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: clean }),
      });
      const json = (await res.json()) as PreverifyResponse;
      if (!res.ok && !json.message) {
        setErrorMsg(json.error || "Gagal memverifikasi akun Roblox.");
      } else {
        setResult(json);
      }
    } catch {
      setErrorMsg("Koneksi bermasalah saat memeriksa akun ke server NSS.");
    } finally {
      setLoading(false);
    }
  };

  const isVerifiedStep = Boolean(result?.verified && result.user);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/70 backdrop-blur-md"
          />

          {/* Bento Glass Modal */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="nss-staff-login-title"
            initial={{ opacity: 0, scale: 0.94, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={IOS_SPRING}
            className="nss-bento relative z-10 w-full max-w-[460px] overflow-hidden rounded-[26px] p-6 sm:p-7"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[var(--nss-border-strong)] bg-black">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/nss-emblem.jpg"
                    alt="NSS Crest"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div>
                  <h2
                    id="nss-staff-login-title"
                    className="font-display text-lg font-bold tracking-tight"
                  >
                    Portal Staff NSS
                  </h2>
                  <p className="text-[11px] text-[var(--nss-text-muted)]">
                    Verifikasi 2-Tahap · Roblox OAuth 2.0
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup modal"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[var(--nss-border)] bg-[var(--nss-inset)] text-[var(--nss-text-muted)] transition-colors hover:text-[var(--nss-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 2-Step Progress Pill */}
            <div className="mt-5 grid grid-cols-2 gap-2">
              <div
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold transition-colors ${
                  !isVerifiedStep
                    ? "border-[var(--nss-border-strong)] bg-[var(--nss-surface-elevated)] text-[var(--nss-text)]"
                    : "border-[#44D298]/35 bg-[#44D298]/10 text-[#44D298]"
                }`}
              >
                <span className="font-mono-num">01</span>
                <span>Cek Akun Map</span>
                {isVerifiedStep && <CheckCircle2 className="ml-auto h-3.5 w-3.5" />}
              </div>
              <div
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold transition-colors ${
                  isVerifiedStep
                    ? "border-[#967DFF]/50 bg-[#967DFF]/12 text-[var(--nss-text)]"
                    : "border-[var(--nss-border)] bg-[var(--nss-inset)] text-[var(--nss-text-muted)] opacity-70"
                }`}
              >
                <span className="font-mono-num">02</span>
                <span>Login Roblox</span>
                {isVerifiedStep ? (
                  <ShieldCheck className="ml-auto h-3.5 w-3.5 text-[#967DFF]" />
                ) : (
                  <Lock className="ml-auto h-3 w-3 opacity-60" />
                )}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {!isVerifiedStep ? (
                /* ===================== STEP 1: USERNAME CHECK ===================== */
                <motion.div
                  key="step-1"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={IOS_SPRING}
                  className="mt-5"
                >
                  <p className="text-xs leading-relaxed text-[var(--nss-text-muted)]">
                    Masukkan <strong className="text-[var(--nss-text)]">Username</strong> atau{" "}
                    <strong className="text-[var(--nss-text)]">UserId Roblox</strong> Anda. Sistem
                    akan mengecek langsung apakah akun Anda terdaftar sebagai Staff di map{" "}
                    <strong className="text-[var(--nss-text)]">Nightfall Silent Slaughter</strong>.
                  </p>

                  <form onSubmit={handleVerify} className="mt-4 space-y-3">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--nss-text-muted)]" />
                      <input
                        type="text"
                        autoFocus
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Contoh: HAAZZZ14 atau 9143744847"
                        className="h-12 w-full rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] pl-10 pr-4 text-sm outline-none transition-colors focus:border-[#967DFF]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={loading || query.trim().length < 2}
                      className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] text-sm font-semibold text-[var(--nss-accent-btn-fg)] transition-opacity hover:opacity-92 disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Memverifikasi ke Map NSS...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4" />
                          <span>Verifikasi Akun Staff</span>
                        </>
                      )}
                    </button>
                  </form>

                  {/* Error / Not Staff Feedback */}
                  {errorMsg && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#FF453A]/35 bg-[#FF453A]/10 p-3.5 text-xs text-[#FF453A]">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{errorMsg}</span>
                    </div>
                  )}

                  {result && !result.verified && (
                    <div className="mt-4 rounded-2xl border border-[#FF453A]/35 bg-[#FF453A]/10 p-4">
                      {result.user && (
                        <div className="mb-2.5 flex items-center gap-3">
                          {result.user.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={result.user.avatarUrl}
                              alt={result.user.username}
                              className="h-10 w-10 rounded-xl border border-[#FF453A]/30 object-cover"
                            />
                          ) : null}
                          <div>
                            <p className="text-xs font-bold text-[var(--nss-text)]">
                              {result.user.displayName} (@{result.user.username})
                            </p>
                            <p className="font-mono-num text-[11px] text-[#FF453A]">
                              Role Map: Tamu (Level 0) · Akses Ditolak
                            </p>
                          </div>
                        </div>
                      )}
                      <p className="text-xs leading-relaxed text-[#FF453A]">
                        {result.message || "Akun tidak terdaftar sebagai Staff map NSS."}
                      </p>
                    </div>
                  )}

                  <div className="mt-5 rounded-xl nss-inset px-3.5 py-2.5 text-[11px] text-[var(--nss-text-muted)]">
                    Role yang dapat masuk:{" "}
                    <span className="font-semibold text-[var(--nss-text)]">
                      Developer · Founder · Moderator · Admin · Guard
                    </span>
                  </div>
                </motion.div>
              ) : (
                /* ===================== STEP 2: VERIFIED -> OAUTH BUTTON ===================== */
                <motion.div
                  key="step-2"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={IOS_SPRING}
                  className="mt-5 space-y-4"
                >
                  <div className="rounded-2xl border border-[#44D298]/35 bg-[#44D298]/8 p-4">
                    <div className="flex items-center gap-3.5">
                      {result?.user?.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={result.user.avatarUrl}
                          alt={result.user.username}
                          className="h-14 w-14 rounded-2xl border border-[var(--nss-border-strong)] bg-black object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] font-display text-base font-bold">
                          {result?.user?.username.slice(0, 2).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#44D298]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>Terverifikasi di Map NSS</span>
                        </div>
                        <p className="mt-0.5 truncate text-sm font-bold">
                          {result?.user?.displayName}
                        </p>
                        <p className="font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                          @{result?.user?.username} · ID {result?.user?.userId}
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-[var(--nss-border)] pt-3">
                      <RoleBadge
                        level={result?.user?.roleLevel || 1}
                        size="sm"
                        showLevel
                      />
                      <span className="font-mono-num text-[10px] text-[var(--nss-text-muted)]">
                        {result?.user?.isPermanent ? "PERMANEN & KEBAL" : "DATASTORE VERIFIED"}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs leading-relaxed text-[var(--nss-text-muted)]">
                    Lanjutkan konfirmasi kepemilikan akun{" "}
                    <strong className="text-[var(--nss-text)]">
                      @{result?.user?.username}
                    </strong>{" "}
                    melalui halaman resmi Roblox OAuth 2.0 untuk membuka Staff Command Center.
                  </p>

                  <RobloxButton
                    href={`/api/auth/roblox/login?expectedUserId=${result?.user?.userId}`}
                    label={`Login with Roblox (@${result?.user?.username})`}
                    size="lg"
                    className="w-full"
                  />

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--nss-border)] bg-[var(--nss-inset)] py-2.5 text-xs font-semibold text-[var(--nss-text-muted)] transition-colors hover:text-[var(--nss-text)]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>Ganti Username Lain</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
