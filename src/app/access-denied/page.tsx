import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldAlert, Wrench } from "lucide-react";
import { RobloxButton } from "@/components/ui/RobloxButton";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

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
            {isOAuthNotSetup ? "SETUP REQUIRED" : "403 · ROLE GATE"}
          </span>
        </div>

        <h1 className="mt-5 font-display text-2xl font-bold tracking-tight">
          {isOAuthNotSetup
            ? "Roblox OAuth 2.0 Belum Dikonfigurasi"
            : "Akses Portal Staff Ditolak"}
        </h1>

        {isOAuthNotSetup ? (
          <div className="mt-3 space-y-3 text-xs leading-relaxed text-[var(--nss-text-muted)]">
            <p>
              Environment variable{" "}
              <code className="font-mono-num text-[var(--nss-text)]">
                ROBLOX_OAUTH_CLIENT_ID
              </code>{" "}
              dan{" "}
              <code className="font-mono-num text-[var(--nss-text)]">
                ROBLOX_OAUTH_CLIENT_SECRET
              </code>{" "}
              belum diisi di Vercel Project Settings.
            </p>
            <div className="rounded-2xl nss-inset p-4 space-y-1.5 font-mono-num text-[11px]">
              <p className="text-[var(--nss-text)] font-semibold">
                Langkah Aktifkan Login with Roblox:
              </p>
              <p>1. Buka Roblox Creator Hub → Credentials → OAuth 2.0 Apps</p>
              <p>2. Buat App baru dengan scope: openid, profile</p>
              <p>3. Isi Redirect URI: https://&lt;domain-vercel&gt;/api/auth/roblox/callback</p>
              <p>4. Masukkan Client ID &amp; Secret ke Vercel Environment Variables</p>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-3 text-xs leading-relaxed text-[var(--nss-text-muted)]">
            <p>
              {username ? (
                <>
                  Akun Roblox{" "}
                  <strong className="text-[var(--nss-text)]">@{username}</strong>{" "}
                  {userId ? <span className="font-mono-num">(ID: {userId})</span> : null}{" "}
                  tidak terdaftar sebagai Staff aktif di map{" "}
                  <strong className="text-[var(--nss-text)]">
                    Nightfall Silent Slaughter
                  </strong>
                  .
                </>
              ) : (
                "Autentikasi gagal atau akun Roblox Anda tidak memiliki jabatan Staff terdaftar di map NSS."
              )}
            </p>
            <div className="rounded-2xl nss-inset p-4 text-[11px]">
              <p className="font-semibold text-[var(--nss-text)]">
                Role yang Diizinkan Masuk:
              </p>
              <p className="mt-1.5 text-[var(--nss-text-muted)]">
                Developer (L5) · Founder (L4) · Moderator (L3) · Admin (L2) · Guard (L1)
              </p>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-4 text-xs font-semibold transition-colors hover:border-[var(--nss-text-muted)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Beranda</span>
          </Link>
          {!isOAuthNotSetup && (
            <RobloxButton size="sm" label="Coba Akun Roblox Lain" />
          )}
        </div>
      </div>
    </div>
  );
}
