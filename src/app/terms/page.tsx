import React from "react";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export const metadata = {
  title: "Ketentuan Layanan — Nightfall Silent Slaughter (NSS)",
};

export default function TermsPage() {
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
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] text-[#967DFF]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight">
                Ketentuan Layanan
              </h1>
              <p className="text-xs text-[var(--nss-text-muted)]">
                Nightfall Silent Slaughter (NSS) · Terakhir diperbarui Desember 2026
              </p>
            </div>
          </div>

          <div className="mt-7 space-y-5 text-sm leading-relaxed text-[var(--nss-text-muted)]">
            <section>
              <h2 className="font-display text-base font-bold text-[var(--nss-text)]">
                1. Cakupan Layanan
              </h2>
              <p className="mt-1.5">
                Portal web Nightfall Silent Slaughter (NSS) menyediakan informasi publik pengalaman
                Roblox NSS serta panel kendali internal (Staff Command Center) khusus bagi Staff
                terdaftar: Developer, Founder, Moderator, Admin, dan Guard.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-[var(--nss-text)]">
                2. Aturan Penggunaan Staff
              </h2>
              <p className="mt-1.5">
                Setiap Staff wajib mematuhi Standar Komunitas Roblox serta peraturan internal NSS.
                Penyalahgunaan fitur moderasi, broadcast, atau manajemen katalog tercatat otomatis
                dalam Audit Trail dan dapat berakibat pencabutan jabatan Staff secara permanen.
              </p>
            </section>

            <section>
              <h2 className="font-display text-base font-bold text-[var(--nss-text)]">
                3. Kepatuhan Roblox
              </h2>
              <p className="mt-1.5">
                Website ini merupakan portal independen milik komunitas Nightfall Silent Slaughter
                dan tidak berafiliasi langsung dengan Roblox Corporation. Seluruh teks yang dikirim
                ke dalam pengalaman Roblox tetap melalui penyaringan resmi{" "}
                <code className="font-mono-num">TextService</code>.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
