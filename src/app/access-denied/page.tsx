import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldAlert, Wrench } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const REASON_COPY: Record<
  string,
  { badge: string; title: string; detail: string }
> = {
  not_staff: {
    badge: "403 · ROLE GATE",
    title: "Akses Portal Staff Ditolak",
    detail:
      "Akun Roblox Anda tidak terdaftar sebagai Staff aktif (Developer, Founder, Moderator, Admin, atau Guard) di map Nightfall Silent Slaughter.",
  },
  account_mismatch: {
    badge: "403 · ACCOUNT MISMATCH",
    title: "Akun Roblox Tidak Cocok",
    detail:
      "Akun yang Anda gunakan saat Login di Roblox berbeda dengan akun Staff yang Anda verifikasi pada tahap 1. Pastikan Anda login di Roblox menggunakan akun Staff yang sama.",
  },
  invalid_state: {
    badge: "400 · SESSION EXPIRED",
    title: "Sesi OAuth Kedaluwarsa",
    detail:
      "Token keamanan login (state/PKCE) sudah kedaluwarsa atau dibuka dari domain berbeda. Silakan ulangi verifikasi dari beranda.",
  },
  oauth_cancelled: {
    badge: "CANCELLED",
    title: "Otorisasi Roblox Dibatalkan",
    detail: "Anda membatalkan persetujuan login di halaman Roblox OAuth 2.0.",
  },
  token_exchange_failed: {
    badge: "502 · OAUTH ERROR",
    title: "Gagal Menukar Token Roblox",
    detail:
      "Roblox menolak penukaran kode OAuth (pastikan Redirect URI di Roblox Creator Hub sudah berisi https://nightfallsilentslaughter.web.id/api/auth/roblox/callback dan Client Secret cocok).",
  },
  oauth_not_configured: {
    badge: "SETUP REQUIRED",
    title: "Roblox OAuth 2.0 Belum Dikonfigurasi",
    detail:
      "Environment variable ROBLOX_OAUTH_CLIENT_ID dan ROBLOX_OAUTH_CLIENT_SECRET belum diisi di Vercel Project Settings.",
  },
};

export default async function AccessDeniedPage({
  searchParams,
}: {
  searchParams: Promise<{ reason?: string; username?: string; userId?: string }>;
}) {
  const params = await searchParams;
  const reason = params.reason || "not_staff";
  const username = params.username;
  const userId = params.userId;

  const isOAuthNotSetup = reason === "oauth_not_configured";
  const info = REASON_COPY[reason] || {
    badge: `AUTH · ${reason.toUpperCase()}`,
    title: "Autentikasi Gagal",
    detail:
      "Terjadi kendala saat memverifikasi akun Roblox Anda. Silakan kembali ke beranda dan coba lagi.",
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-4 py-12 nss-grid-bg">
      <div className="fixed right-5 top-5">
        <ThemeToggle />
      </div>

      <div className="nss-bento w-full max-w-lg rounded-[24px] p-7 sm:p-9">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 overflow-hidden rounded-full border border-[var(--nss-border-strong)] bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/nss-emblem.jpg"
                alt="NSS Crest"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#FF453A]/30 bg-[#FF453A]/10 text-[#FF453A]">
              {isOAuthNotSetup ? (
                <Wrench className="h-5 w-5 text-[#EEC05C]" />
              ) : (
                <ShieldAlert className="h-5 w-5" />
              )}
            </div>
          </div>
          <span className="rounded-full border border-[var(--nss-border)] bg-[var(--nss-inset)] px-3 py-1 font-mono-num text-[11px] text-[var(--nss-text-muted)]">
            {info.badge}
          </span>
        </div>

        <h1 className="mt-5 font-display text-2xl font-bold tracking-tight">
          {info.title}
        </h1>

        <div className="mt-3 space-y-3 text-xs leading-relaxed text-[var(--nss-text-muted)]">
          {username ? (
            <p>
              Akun Roblox{" "}
              <strong className="text-[var(--nss-text)]">@{username}</strong>{" "}
              {userId ? <span className="font-mono-num">(ID: {userId})</span> : null}
              :{" "}
              {info.detail}
            </p>
          ) : (
            <p>{info.detail}</p>
          )}

          <div className="rounded-2xl nss-inset p-4 text-[11px]">
            <p className="font-semibold text-[var(--nss-text)]">
              Role Staff yang Diizinkan Masuk:
            </p>
            <p className="mt-1.5 text-[var(--nss-text-muted)]">
              Developer (L5) · Founder (L4) · Moderator (L3) · Admin (L2) · Guard (L1)
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] px-4 text-xs font-semibold text-[var(--nss-accent-btn-fg)] transition-opacity hover:opacity-90"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Beranda &amp; Coba Lagi</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
