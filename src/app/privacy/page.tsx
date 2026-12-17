import React from "react";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export const metadata = {
  title: "Kebijakan Privasi — Nightfall Silent Slaughter (NSS)",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen nss-grid-bg px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--nss-border)] bg-[var(--nss-surface)] px-3.5 py-2 text-xs font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Beranda</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="nss-bento rounded-[24px] p-7 sm:p-10">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] text-[#44D298]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight">
                Kebijakan Privasi
              </h1>
              <p className="text-xs text-[var(--nss-text-muted)]">
                Nightfall Silent Slaughter (NSS) · Terakhir diperbarui Desember 2026
              </p>
            </div>
          </div>

          <div className="mt-7 space-y-5 text-sm leading-relaxed text-[var(--nss-text-muted)]">
            <section>
              <h2 className="font-display text-base font-bold text-[var(--nss-text)]">
                1. Data yang Kami Akses melalui Roblox OAuth 2.0
              </h2>
              <p className="mt-1.5">
                Saat Anda masuk menggunakan tombol <strong>Login with Roblox</strong>, kami hanya
                meminta cakupan minimal (<code className="font-mono-num">openid</code> dan{" "}
                <code className="font-mono-num">profile</code>) untuk membaca Roblox UserId,
                Username, DisplayName, dan foto profil avatar Anda. Kami tidak pernah meminta atau
                menyimpan kata sandi Roblox Anda.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-[var(--nss-text)]">
                2. Tujuan Penggunaan Data
              </h2>
              <p className="mt-1.5">
                Roblox UserId digunakan semata-mata untuk memverifikasi apakah akun Anda terdaftar
                sebagai Staff resmi (Developer, Founder, Moderator, Admin, atau Guard) di pengalaman
                Nightfall Silent Slaughter serta mencatat audit log tindakan moderasi demi keamanan
                komunitas.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-[var(--nss-text)]">
                3. Penyimpanan &amp; Keamanan
              </h2>
              <p className="mt-1.5">
                Sesi login disimpan menggunakan cookie terenkripsi HttpOnly yang terhubung ke
                database Supabase dengan Row Level Security (RLS). Anda dapat keluar kapan saja
                untuk mencabut sesi aktif, atau mencabut akses aplikasi ini langsung dari Pengaturan
                Akun Roblox Anda.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-[var(--nss-text)]">
                4. Kontak
              </h2>
              <p className="mt-1.5">
                Untuk pertanyaan terkait privasi atau penghapusan data sesi, silakan hubungi tim
                pengelola melalui email resmi{" "}
                <span className="font-mono-num text-[var(--nss-text)]">
                  nightfallsilentslaughter.web.id@gmail.com
                </span>
                .
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
