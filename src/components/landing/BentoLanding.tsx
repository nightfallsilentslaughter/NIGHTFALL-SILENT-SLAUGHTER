"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Calendar,
  ChevronRight,
  Crown,
  Disc3,
  ExternalLink,
  Gamepad2,
  Heart,
  Headphones,
  Lock,
  Music2,
  Radio,
  Server,
  Shield,
  ShieldCheck,
  Sparkles,
  Terminal,
  Users,
  Zap,
} from "lucide-react";
import { StaffLoginModal } from "@/components/auth/StaffLoginModal";
import {
  StaffProfileModal,
  StaffRoleIcon,
} from "@/components/landing/StaffProfileModal";
import { BentoCard, IOS_SPRING } from "@/components/ui/BentoCard";
import { RobloxButton } from "@/components/ui/RobloxButton";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NSS_EXPERIENCE, ROLES, getRoleMeta, type RoleLevel } from "@/lib/nss-config";
import type {
  PublicPortfolioData,
  PublicStaffMember,
} from "@/lib/public-portfolio";
import type { StaffSessionUser } from "@/lib/session";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

const NAV_LINKS = [
  { id: "home", label: "Home" },
  { id: "about", label: "Tentang" },
  { id: "staff", label: "Staff" },
  { id: "activities", label: "Fitur" },
  { id: "rules", label: "Peraturan" },
  { id: "contact", label: "Gabung" },
] as const;

const ROLE_FILTERS: Array<{ level: "ALL" | RoleLevel; label: string }> = [
  { level: "ALL", label: "Semua Staff" },
  { level: 5, label: "Developer" },
  { level: 4, label: "Founder" },
  { level: 3, label: "Moderator" },
  { level: 2, label: "Admin" },
  { level: 1, label: "Guard" },
];

const NSS_MISSIONS = [
  "Menghadirkan ruang hangout malam dan club Roblox yang rapi, elegan, serta nyaman bagi seluruh pemain.",
  "Menjaga solidaritas, rasa saling menghargai, dan lingkungan komunitas yang sehat tanpa drama maupun diskriminasi.",
  "Terus berinovasi lewat fitur eksklusif: Auto-DJ real-time, 20 Animasi Title, sistem Carry/Dance, hingga kontrol web fullstack.",
  "Menjalankan moderasi profesional, adil, dan transparan oleh jajaran Staff terverifikasi dari Guard hingga Developer.",
];

const NSS_ACTIVITIES = [
  {
    icon: Music2,
    accent: "#967DFF",
    title: "Club Auto-DJ & Jukebox",
    desc: "Radio server tersinkronisasi lintas semua pemain, sistem antrian lagu bersama, dan request Audio ID custom.",
  },
  {
    icon: Sparkles,
    accent: "#EEC05C",
    title: "20 Animasi Custom Title",
    desc: "Tampilkan gaya unikmu dengan 20 background Custom Title & DisplayName animasi 12 FPS di overhead serta chat.",
  },
  {
    icon: Gamepad2,
    accent: "#5CA0FF",
    title: "Dance, Emote & Carry",
    desc: "Koleksi gerakan tarian R15/R6 sinkron dan berbagai gaya gendong interaktif untuk seru-seruan bareng teman.",
  },
  {
    icon: Headphones,
    accent: "#44D298",
    title: "Hangout & Night Vibes",
    desc: "Suasana club malam modern dengan tema Dark/Light iOS-smooth, avatar spotlight, dan interaksi sosial real-time.",
  },
  {
    icon: Crown,
    accent: "#F2925C",
    title: "VIP Gratis & VVIP Eksklusif",
    desc: "Member Komunitas NSS otomatis mendapat badge VIP gratis, serta pilihan VVIP permanen untuk fitur kustom penuh.",
  },
  {
    icon: Radio,
    accent: "#967DFF",
    title: "Event & Broadcast Global",
    desc: "Pengumuman langsung lintas server, papan peringkat Top Donate & Top Like non-staff, serta notifikasi apresiasi live.",
  },
];

const NSS_RULES = [
  {
    num: "01",
    title: "KEANGGOTAAN & IDENTITAS KOMUNITAS",
    items: [
      {
        label: "Gabung Komunitas Resmi",
        text: "Bergabung ke Komunitas Roblox Nightfall Silent Slaughter (Group #1101887130) otomatis mengaktifkan benefit VIP Komunitas gratis selama menjadi anggota.",
      },
      {
        label: "Hormati Identitas & Jabatan",
        text: "Dilarang keras mengaku sebagai Staff (Developer, Founder, Moderator, Admin, atau Guard) atau meniru identitas pengelola resmi NSS.",
      },
      {
        label: "Kepatuhan Akun",
        text: "Setiap pemain bertanggung jawab penuh atas akun dan aktivitasnya selama berada di dalam map maupun komunitas.",
      },
    ],
  },
  {
    num: "02",
    title: "ETIKA, SIKAP & KENYAMANAN BERSAMA",
    items: [
      {
        label: "Saling Menghargai",
        text: "Wajib menjaga sopan santun, merangkul pemain baru, dan menciptakan suasana nongkrong yang ramah serta inklusif.",
      },
      {
        label: "Anti-Drama & Toxic",
        text: "Dilarang memprovokasi keributan, bullying, pelecehan, ujaran kebencian, SARA, maupun menyebarkan privasi pemain lain.",
      },
      {
        label: "Batasan Konten",
        text: "Semua pesan chat, Custom Title, dan interaksi wajib mematuhi Standar Komunitas Roblox (bebas NSFW dan kata kasar).",
      },
    ],
  },
  {
    num: "03",
    title: "ATURAN BERMAIN, AUDIO & FAIR PLAY",
    items: [
      {
        label: "Anti-Cheat & Exploit",
        text: "Penggunaan script ilegal, exploit, bug abuse, atau alat pihak ketiga yang mengganggu server akan langsung ditindak tegas.",
      },
      {
        label: "Audio & Musik Tertib",
        text: "Dilarang menyalahgunakan request Audio ID yang bising ekstrem, melanggar hak cipta berat, atau mengganggu kenyamanan pemain lain.",
      },
      {
        label: "Tanpa Promosi Luar",
        text: "Dilarang melakukan spam, promosi server/map lain, atau membagikan tautan luar di dalam chat permainan.",
      },
    ],
  },
  {
    num: "04",
    title: "SISTEM PERINGATAN & SANKSI STAFF",
    items: [
      {
        label: "Peringatan Bertahap (Warn / Freeze / Jail)",
        text: "Pelanggaran ringan akan diberikan Warn tercatat, pembatasan gerak sementara, atau pembinaan langsung oleh Staff bertugas.",
      },
      {
        label: "Kick & Ban Resmi",
        text: "Pelanggaran berulang atau berat (Exploit, SARA, pelecehan, penghinaan berat) dikenakan Kick hingga Ban temporer/permanen lintas server.",
      },
      {
        label: "Transparansi Audit",
        text: "Seluruh tindakan moderasi Staff tercatat di Audit Trail sistem web NSS demi menjaga keadilan dan mencegah penyalahgunaan wewenang.",
      },
    ],
  },
];

const JOIN_REQUIREMENTS = [
  "Memiliki akun Roblox aktif dan mematuhi seluruh Standar Komunitas Roblox.",
  "Menjaga sikap ramah, sportif, saling menghargai, serta bebas drama maupun toxic.",
  "Bergabung ke Komunitas Roblox Nightfall Silent Slaughter untuk menikmati VIP gratis.",
  "Siap mengikuti aturan map serta menghormati keputusan Staff yang sedang bertugas.",
  "Tidak menggunakan exploit, cheat, atau melakukan spam di dalam server.",
];

function SectionHeader({
  eyebrow,
  title,
  accent,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  accent: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-7 flex flex-col items-center text-center">
      <span className="inline-flex items-center gap-2 rounded-full border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] px-3.5 py-1 font-mono-num text-[11px] font-semibold uppercase tracking-[0.18em] text-[#967DFF]">
        {eyebrow}
      </span>
      <h2 className="mt-3.5 font-display text-2xl font-extrabold tracking-[-0.03em] sm:text-4xl">
        {title}{" "}
        <span className="bg-gradient-to-r from-[#967DFF] via-[#5CA0FF] to-[#44D298] bg-clip-text text-transparent">
          {accent}
        </span>
      </h2>
      <div className="mt-3.5 h-[2px] w-16 rounded-full bg-gradient-to-r from-transparent via-[#967DFF] to-transparent" />
      {subtitle && (
        <p className="mt-3.5 max-w-2xl text-xs leading-relaxed text-[var(--nss-text-muted)] sm:text-sm">
          {subtitle}
        </p>
      )}
    </div>
  );
}

export function BentoLanding({
  initialUser,
  initialPortfolio,
  allowLocalDevLogin = false,
}: {
  initialUser: StaffSessionUser | null;
  initialPortfolio: PublicPortfolioData;
  allowLocalDevLogin?: boolean;
}) {
  const [portfolio, setPortfolio] = useState<PublicPortfolioData>(initialPortfolio);
  const [activeSection, setActiveSection] = useState<string>("home");
  const [staffFilter, setStaffFilter] = useState<"ALL" | RoleLevel>("ALL");
  const [selectedStaff, setSelectedStaff] = useState<PublicStaffMember | null>(null);
  const [lbTab, setLbTab] = useState<"donate" | "like">("donate");
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [devLoading, setDevLoading] = useState(false);

  // Realtime Supabase subscription + periodic portfolio refresh
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const res = await fetch("/api/public/telemetry", { cache: "no-store" });
        if (res.ok && active) {
          const data = (await res.json()) as PublicPortfolioData;
          setPortfolio(data);
        }
      } catch {
        // silent retry
      }
    };

    const supabase = getSupabaseBrowser();
    const channel = supabase
      ? supabase
          .channel("nss-portfolio-live")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "live_servers" },
            () => {
              void refresh();
            }
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "leaderboard_snapshots" },
            () => {
              void refresh();
            }
          )
          .subscribe()
      : null;

    const timer = setInterval(refresh, 25_000);
    return () => {
      active = false;
      clearInterval(timer);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, []);

  // Scroll-spy for active navbar section indicator
  useEffect(() => {
    const ids = NAV_LINKS.map((l) => l.id);
    const onScroll = () => {
      const y = window.scrollY + 140;
      let current = "home";
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= y) {
          current = id;
        }
      }
      setActiveSection(current);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const filteredStaff = useMemo(() => {
    if (staffFilter === "ALL") return portfolio.staffMembers;
    return portfolio.staffMembers.filter((m) => m.roleLevel === staffFilter);
  }, [portfolio.staffMembers, staffFilter]);

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: portfolio.staffMembers.length };
    for (const m of portfolio.staffMembers) {
      counts[m.roleLevel] = (counts[m.roleLevel] || 0) + 1;
    }
    return counts;
  }, [portfolio.staffMembers]);

  const lbEntries = lbTab === "donate" ? portfolio.topDonate : portfolio.topLike;

  const handleLocalDevPreview = async () => {
    setDevLoading(true);
    try {
      const res = await fetch("/api/auth/dev-preview", { method: "POST" });
      if (res.ok) window.location.href = "/dashboard";
    } finally {
      setDevLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden nss-grid-bg">
      {/* Subtle Top Ambient Halo */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-[480px] opacity-55 dark:opacity-45"
        style={{
          background:
            "radial-gradient(58% 52% at 50% 0%, rgba(150,125,255,0.16) 0%, rgba(92,160,255,0.06) 42%, transparent 75%)",
        }}
      />

      {/* ================================================================== */}
      {/* STICKY FLOATING GLASS NAVBAR WITH SCROLL-SPY                       */}
      {/* ================================================================== */}
      <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6">
        <div className="mx-auto flex max-w-[1260px] items-center justify-between rounded-2xl border border-[var(--nss-border)] bg-[var(--nss-surface)]/85 px-4 py-2.5 backdrop-blur-xl shadow-xs">
          <a href="#home" className="group flex items-center gap-3">
            <div className="relative h-10 w-10 shrink-0 rounded-full bg-black p-[1.5px] ring-1 ring-[var(--nss-border-strong)] transition-transform duration-200 group-hover:scale-105">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/nss-emblem.jpg"
                alt="Nightfall Silent Slaughter Crest"
                className="h-full w-full rounded-full object-cover"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#44D298] ring-2 ring-[var(--nss-surface)]" />
            </div>
            <div className="hidden sm:block">
              <p className="font-display text-sm font-bold leading-none tracking-tight">
                Nightfall Silent Slaughter
              </p>
              <p className="mt-1 font-mono-num text-[10px] tracking-wider text-[var(--nss-text-muted)]">
                NSS PORTFOLIO &amp; MAP CONTROL
              </p>
            </div>
          </a>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                    isActive
                      ? "bg-[#967DFF]/15 text-[#967DFF]"
                      : "text-[var(--nss-text-muted)] hover:bg-[var(--nss-inset)] hover:text-[var(--nss-text)]"
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {initialUser ? (
              <Link
                href="/dashboard"
                className="inline-flex h-9 items-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] px-3.5 text-xs font-semibold text-[var(--nss-accent-btn-fg)] transition-opacity hover:opacity-90"
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>Command Center</span>
              </Link>
            ) : (
              <RobloxButton
                size="sm"
                label="Login with Roblox"
                onClick={() => setLoginModalOpen(true)}
              />
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1260px] space-y-20 px-4 pb-16 pt-6 sm:px-6">
        {/* ================================================================ */}
        {/* SECTION 1: HERO PORTFOLIO BENTO (#home)                          */}
        {/* ================================================================ */}
        <section id="home" className="scroll-mt-24">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Hero Main Card (8 Cols) */}
            <BentoCard className="lg:col-span-8 p-6 sm:p-8" delay={0.02}>
              <div className="flex h-full flex-col justify-between gap-7">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 py-1 text-[11px] font-medium">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#44D298] opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#44D298]" />
                      </span>
                      <span>Official Roblox Experience &amp; Community Portfolio</span>
                    </span>
                    <span className="rounded-full border border-[var(--nss-border)] px-2.5 py-1 font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                      EST. {portfolio.foundedDate}
                    </span>
                  </div>

                  {/* Floating Emblem + Official Crowned Banner */}
                  <div className="relative mt-5 flex flex-col items-center gap-4 overflow-hidden rounded-2xl border border-white/10 bg-[#05060a] px-5 py-6 sm:flex-row sm:px-7">
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-0 opacity-60"
                      style={{
                        background:
                          "radial-gradient(55% 80% at 25% 50%, rgba(92,160,255,0.28) 0%, rgba(150,125,255,0.14) 45%, transparent 80%)",
                      }}
                    />

                    <div className="animate-nss-float relative z-10 h-24 w-24 shrink-0 rounded-full border-2 border-[#5CA0FF]/45 bg-black p-1 shadow-[0_0_38px_rgba(92,160,255,0.28)] sm:h-28 sm:w-28">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/nss-emblem.jpg"
                        alt="NSS Wolf Emblem"
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>

                    <div className="relative z-10 flex-1">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/nss-banner.jpg"
                        alt="Nightfall Silent Slaughter Banner"
                        className="mx-auto max-h-[145px] w-full object-contain sm:mx-0 sm:max-h-[155px]"
                      />
                    </div>
                  </div>

                  <div className="mt-6">
                    <p className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.22em] text-[#967DFF]">
                      Solidaritas · Estetika · Dominasi
                    </p>
                    <h1 className="mt-2 font-display text-3xl font-extrabold leading-[1.08] tracking-[-0.035em] sm:text-4xl">
                      Nightfall Silent Slaughter.{" "}
                      <span className="text-[var(--nss-text-muted)]">
                        Komunitas &amp; Pengalaman Malam Terbaik di Roblox.
                      </span>
                    </h1>
                    <p className="mt-3.5 max-w-2xl text-sm leading-relaxed text-[var(--nss-text-muted)]">
                      Tempat berkumpul, menikmati musik Auto-DJ, berkreasi dengan 20 Animasi
                      Title, hingga bersosialisasi dalam satu ekosistem rapi yang dikelola langsung
                      oleh jajaran Staff terverifikasi secara real-time.
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-2.5">
                    <a
                      href={NSS_EXPERIENCE.playUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] px-5 text-xs font-semibold text-[var(--nss-accent-btn-fg)] transition-opacity hover:opacity-92 active:scale-[0.98]"
                    >
                      <Gamepad2 className="h-4 w-4" />
                      <span>Mainkan Map NSS</span>
                      <ExternalLink className="h-3.5 w-3.5 opacity-75" />
                    </a>

                    <a
                      href="#about"
                      className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-4 text-xs font-semibold transition-colors hover:border-[var(--nss-text-muted)]"
                    >
                      <span>Jelajahi Portofolio</span>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </a>

                    {initialUser ? (
                      <Link
                        href="/dashboard"
                        className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#967DFF]/45 bg-[#967DFF]/12 px-4 text-xs font-semibold text-[#967DFF] transition-colors hover:bg-[#967DFF]/20"
                      >
                        <Terminal className="h-3.5 w-3.5" />
                        <span>Dashboard (@{initialUser.username})</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setLoginModalOpen(true)}
                        className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[#967DFF]/40 bg-[#967DFF]/10 px-4 text-xs font-semibold text-[#967DFF] transition-colors hover:bg-[#967DFF]/18"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Portal Staff</span>
                      </button>
                    )}

                    {allowLocalDevLogin && !initialUser && (
                      <button
                        type="button"
                        onClick={handleLocalDevPreview}
                        disabled={devLoading}
                        className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--nss-border)] px-3 text-[11px] font-semibold text-[var(--nss-text-muted)]"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>{devLoading ? "..." : "Dev Preview"}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Compact Live Ecosystem Trust Strip */}
                <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--nss-border)] pt-5 sm:grid-cols-3">
                  {[
                    {
                      icon: Users,
                      title: "Komunitas Resmi Roblox",
                      sub: `Group #${NSS_EXPERIENCE.groupId}`,
                    },
                    {
                      icon: ShieldCheck,
                      title: `${portfolio.staffMembers.length} Staff Terverifikasi`,
                      sub: "Sinkron langsung dari Map",
                    },
                    {
                      icon: Zap,
                      title: "Kontrol Web Real-Time",
                      sub: "Open Cloud + Supabase",
                    },
                  ].map((feat) => (
                    <div
                      key={feat.title}
                      className="flex items-center gap-3 rounded-xl nss-inset px-3.5 py-2.5"
                    >
                      <feat.icon className="h-4 w-4 shrink-0 text-[#967DFF]" />
                      <div>
                        <p className="text-xs font-semibold leading-tight">{feat.title}</p>
                        <p className="mt-0.5 font-mono-num text-[10px] text-[var(--nss-text-muted)]">
                          {feat.sub}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </BentoCard>

            {/* Right Bento Stack: Live Server Pulse + Auto-DJ Live (4 Cols) */}
            <div className="flex flex-col gap-4 lg:col-span-4">
              <BentoCard className="flex-1 p-5" delay={0.07}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Activity className="h-4 w-4 text-[#44D298]" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                      Live Server Pulse
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--nss-border)] bg-[var(--nss-inset)] px-2.5 py-0.5 font-mono-num text-[10px]">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        portfolio.bridgeConnected ? "bg-[#44D298]" : "bg-[#EEC05C]"
                      }`}
                    />
                    {portfolio.bridgeConnected ? "LIVE SYNC" : "STANDBY"}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl nss-inset p-4">
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--nss-text-muted)]">
                      <Users className="h-3.5 w-3.5" />
                      <span>Pemain Online</span>
                    </div>
                    <p className="mt-2 font-mono-num text-3xl font-bold tracking-tight">
                      {portfolio.onlinePlayers}
                    </p>
                  </div>

                  <div className="rounded-2xl nss-inset p-4">
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--nss-text-muted)]">
                      <Server className="h-3.5 w-3.5" />
                      <span>Server Aktif</span>
                    </div>
                    <p className="mt-2 font-mono-num text-3xl font-bold tracking-tight">
                      {portfolio.activeServers}
                    </p>
                  </div>
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-[11px] text-[var(--nss-text-muted)]">
                    <span>Kapasitas Live Club</span>
                    <span className="font-mono-num">
                      {portfolio.onlinePlayers} / {Math.max(1, portfolio.activeServers) * 50}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--nss-inset)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#967DFF] via-[#5CA0FF] to-[#44D298] transition-all duration-500"
                      style={{
                        width: `${Math.min(
                          100,
                          Math.max(
                            8,
                            (portfolio.onlinePlayers /
                              (Math.max(1, portfolio.activeServers) * 50)) *
                              100
                          )
                        )}%`,
                      }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-xl nss-inset px-3.5 py-2.5 text-xs">
                  <span className="text-[var(--nss-text-muted)]">Komunitas Roblox</span>
                  <span className="font-mono-num font-bold text-[#44D298]">
                    {portfolio.groupMemberCount !== null
                      ? `${portfolio.groupMemberCount.toLocaleString("id-ID")} Member`
                      : "Aktif"}
                  </span>
                </div>
              </BentoCard>

              <BentoCard className="p-5" delay={0.12}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Disc3 className="h-4 w-4 animate-spin text-[#967DFF] [animation-duration:7s]" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                      Club Auto-DJ Live
                    </span>
                  </div>
                  <div className="flex h-4 items-end gap-[3px]">
                    <span className="h-full w-[2.5px] origin-bottom rounded-full bg-[#967DFF] animate-eq-1" />
                    <span className="h-full w-[2.5px] origin-bottom rounded-full bg-[#5CA0FF] animate-eq-2" />
                    <span className="h-full w-[2.5px] origin-bottom rounded-full bg-[#44D298] animate-eq-3" />
                    <span className="h-full w-[2.5px] origin-bottom rounded-full bg-[#EEC05C] animate-eq-4" />
                    <span className="h-full w-[2.5px] origin-bottom rounded-full bg-[#F2925C] animate-eq-5" />
                  </div>
                </div>

                <div className="mt-4 rounded-2xl nss-inset p-4">
                  <p className="truncate font-display text-base font-bold tracking-tight">
                    {portfolio.nowPlaying?.title || "Nightfall Midnight Pulse"}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--nss-text-muted)]">
                    {portfolio.nowPlaying?.artist || "NSS Server Auto-DJ"} ·{" "}
                    {portfolio.nowPlaying?.collectionName || "Electro Club & Dance"}
                  </p>
                  <div className="mt-3 flex items-center justify-between border-t border-[var(--nss-border)] pt-2.5 text-[11px] text-[var(--nss-text-muted)]">
                    <span>DJ: {portfolio.nowPlaying?.playedBy || "Auto-DJ"}</span>
                    <span className="font-mono-num">
                      Queue: {portfolio.nowPlaying?.queueCount ?? 2}
                    </span>
                  </div>
                </div>
              </BentoCard>
            </div>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 2: TENTANG KAMI — VISI, MISI & STATISTIK (#about)        */}
        {/* ================================================================ */}
        <section id="about" className="scroll-mt-24">
          <SectionHeader
            eyebrow="Tentang Kami"
            title="Siapa"
            accent="Nightfall Silent Slaughter"
            subtitle="Komunitas dan pengalaman hangout malam modern di Roblox yang dibangun dengan dedikasi terhadap estetika, kenyamanan sosial, serta sistem tata kelola Staff yang profesional."
          />

          {/* 2-Column Visi & Misi Bento Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <BentoCard className="p-6 sm:p-7" delay={0.04}>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#967DFF]/35 bg-[#967DFF]/12 font-display text-base font-extrabold text-[#967DFF]">
                  V
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold tracking-tight">Visi</h3>
                  <p className="text-[11px] text-[var(--nss-text-muted)]">
                    Arah &amp; Identitas Jangka Panjang NSS
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[var(--nss-text-muted)]">
                Menjadi komunitas dan ruang sosial malam paling solid, estetis, dan berkelas di
                Roblox Indonesia — tempat setiap pemain merasakan kebersamaan yang sehat, musik
                berkualitas, identitas visual eksklusif, serta pelayanan Staff yang adil dan
                profesional.
              </p>
            </BentoCard>

            <BentoCard className="p-6 sm:p-7" delay={0.08}>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#5CA0FF]/35 bg-[#5CA0FF]/12 font-display text-base font-extrabold text-[#5CA0FF]">
                  M
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold tracking-tight">Misi</h3>
                  <p className="text-[11px] text-[var(--nss-text-muted)]">
                    Komitmen Nyata Kami di Dalam Map
                  </p>
                </div>
              </div>
              <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-[var(--nss-text-muted)] sm:text-[13px]">
                {NSS_MISSIONS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5CA0FF]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </BentoCard>
          </div>

          {/* 4 Live Portfolio Stat Cards */}
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <BentoCard className="p-5 text-center" delay={0.1}>
              <div className="mx-auto inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                <span className="h-2 w-2 rounded-full bg-[#44D298]" />
                <span>Total Member</span>
              </div>
              <p className="mt-2 font-mono-num text-2xl font-extrabold tracking-tight sm:text-3xl">
                {portfolio.groupMemberCount !== null
                  ? portfolio.groupMemberCount.toLocaleString("id-ID")
                  : "—"}
              </p>
              <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">
                Komunitas Roblox NSS
              </p>
            </BentoCard>

            <BentoCard className="p-5 text-center" delay={0.13}>
              <div className="mx-auto inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                <Calendar className="h-3.5 w-3.5 text-[#EEC05C]" />
                <span>Tanggal Berdiri</span>
              </div>
              <p className="mt-2 font-mono-num text-2xl font-extrabold tracking-tight sm:text-3xl">
                {portfolio.foundedDate}
              </p>
              <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">02 / 10 / 2025</p>
            </BentoCard>

            <BentoCard className="p-5 text-center" delay={0.16}>
              <div className="mx-auto inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                <Shield className="h-3.5 w-3.5 text-[#967DFF]" />
                <span>Staff Aktif</span>
              </div>
              <p className="mt-2 font-mono-num text-2xl font-extrabold tracking-tight sm:text-3xl">
                {portfolio.staffMembers.length}
              </p>
              <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">
                Sinkron Langsung Map
              </p>
            </BentoCard>

            <BentoCard className="p-5 text-center" delay={0.19}>
              <div className="mx-auto inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                <Activity className="h-3.5 w-3.5 text-[#5CA0FF]" />
                <span>Pemain Online</span>
              </div>
              <p className="mt-2 font-mono-num text-2xl font-extrabold tracking-tight sm:text-3xl">
                {portfolio.onlinePlayers}
              </p>
              <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">
                {portfolio.activeServers} Server Aktif
              </p>
            </BentoCard>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 3: STRUKTUR ORGANISASI & STAFF SHOWCASE (#staff)         */}
        {/* ================================================================ */}
        <section id="staff" className="scroll-mt-24">
          <SectionHeader
            eyebrow="Tim Kami"
            title="Struktur"
            accent="Organisasi & Staff"
            subtitle="Daftar resmi jajaran pengelola Nightfall Silent Slaughter yang tersinkronisasi otomatis langsung dari database map. Klik kartu Staff untuk melihat detail profil Roblox-nya."
          />

          {/* Role Filter Pills */}
          <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
            {ROLE_FILTERS.map((f) => {
              const active = staffFilter === f.level;
              const count = roleCounts[f.level] ?? 0;
              const meta = f.level === "ALL" ? null : ROLES[f.level];
              return (
                <button
                  key={String(f.level)}
                  type="button"
                  onClick={() => setStaffFilter(f.level)}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95"
                  style={{
                    borderColor: active
                      ? meta
                        ? meta.color
                        : "var(--nss-border-strong)"
                      : "var(--nss-border)",
                    backgroundColor: active
                      ? meta
                        ? meta.bgDark
                        : "var(--nss-accent-btn-bg)"
                      : "var(--nss-surface)",
                    color: active
                      ? meta
                        ? meta.color
                        : "var(--nss-accent-btn-fg)"
                      : "var(--nss-text-muted)",
                  }}
                >
                  <span>{f.label}</span>
                  <span className="rounded-md bg-black/15 px-1.5 py-0.5 font-mono-num text-[10px]">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* 4-Column Clickable Staff Cards Grid */}
          {filteredStaff.length === 0 ? (
            <BentoCard className="p-8 text-center" interactive={false}>
              <p className="text-sm font-semibold">
                Belum ada Staff pada kategori jabatan ini.
              </p>
              <p className="mt-1 text-xs text-[var(--nss-text-muted)]">
                Staff yang ditambahkan di map atau melalui Command Center akan otomatis muncul di
                sini.
              </p>
            </BentoCard>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredStaff.map((member, idx) => {
                const roleMeta = getRoleMeta(member.roleLevel);
                return (
                  <motion.button
                    key={member.userId}
                    type="button"
                    onClick={() => setSelectedStaff(member)}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ ...IOS_SPRING, delay: Math.min(idx * 0.03, 0.25) }}
                    className="nss-bento group flex w-full cursor-pointer items-center gap-3.5 rounded-[20px] p-4 text-left transition-all duration-200 hover:-translate-y-1"
                  >
                    <div
                      className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border bg-[var(--nss-inset)]"
                      style={{ borderColor: `${roleMeta.color}48` }}
                    >
                      {member.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={member.avatarUrl}
                          alt={member.displayName}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-display text-base font-bold">
                          {member.username.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      {member.isOnlineInMap && (
                        <span
                          title="Sedang Online di Map NSS"
                          className="absolute bottom-1 right-1 h-2.5 w-2.5 rounded-full bg-[#44D298] ring-2 ring-[var(--nss-surface)]"
                        />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-display text-sm font-bold tracking-tight transition-colors group-hover:text-[#967DFF]">
                        {member.displayName}
                      </h3>
                      <p className="truncate font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                        @{member.username}
                      </p>
                      <div className="mt-2 inline-flex items-center gap-1.5">
                        <span
                          className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: roleMeta.bgDark,
                            color: roleMeta.color,
                            borderColor: `${roleMeta.color}40`,
                          }}
                        >
                          <StaffRoleIcon level={member.roleLevel} className="h-3 w-3" />
                          <span>{member.roleName}</span>
                        </span>
                      </div>
                    </div>

                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--nss-text-muted)] opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                  </motion.button>
                );
              })}
            </div>
          )}
        </section>

        {/* ================================================================ */}
        {/* SECTION 4: AKTIVITAS, FITUR MAP & GLOBAL LEADERBOARD (#activities)*/}
        {/* ================================================================ */}
        <section id="activities" className="scroll-mt-24">
          <SectionHeader
            eyebrow="Aktivitas & Fitur"
            title="Yang Ada di"
            accent="Dalam Map NSS"
            subtitle="Dirancang untuk memberikan pengalaman sosial malam terbaik — dari musik Auto-DJ, 20 animasi title eksklusif, hingga papan peringkat global real-time."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {NSS_ACTIVITIES.map((act, idx) => (
              <BentoCard
                key={act.title}
                className="p-6 transition-transform duration-200 hover:-translate-y-1"
                delay={idx * 0.04}
              >
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-2xl border"
                    style={{
                      backgroundColor: `${act.accent}18`,
                      borderColor: `${act.accent}38`,
                      color: act.accent,
                    }}
                  >
                    <act.icon className="h-5 w-5" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[var(--nss-text-muted)] opacity-45" />
                </div>
                <h3 className="mt-4 font-display text-base font-bold tracking-tight">
                  {act.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--nss-text-muted)]">
                  {act.desc}
                </p>
              </BentoCard>
            ))}
          </div>

          {/* Live Global Leaderboard + Fullstack Staff Portal Bento Row */}
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <BentoCard className="lg:col-span-6 p-6" delay={0.12}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {lbTab === "donate" ? (
                    <Crown className="h-4 w-4 text-[#EEC05C]" />
                  ) : (
                    <Heart className="h-4 w-4 text-[#FF6EC7]" />
                  )}
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                    Global Leaderboard Map
                  </span>
                </div>
                <div className="flex rounded-lg border border-[var(--nss-border)] bg-[var(--nss-inset)] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setLbTab("donate")}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
                      lbTab === "donate"
                        ? "bg-[var(--nss-surface)] text-[var(--nss-text)] shadow-2xs"
                        : "text-[var(--nss-text-muted)]"
                    }`}
                  >
                    Top Donate
                  </button>
                  <button
                    type="button"
                    onClick={() => setLbTab("like")}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors ${
                      lbTab === "like"
                        ? "bg-[var(--nss-surface)] text-[var(--nss-text)] shadow-2xs"
                        : "text-[var(--nss-text-muted)]"
                    }`}
                  >
                    Top Like
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                {lbEntries.length > 0 ? (
                  lbEntries.slice(0, 5).map((entry, idx) => (
                    <div
                      key={`${entry.userId}-${idx}`}
                      className="flex items-center justify-between rounded-xl nss-inset px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-lg font-mono-num text-xs font-bold"
                          style={{
                            backgroundColor:
                              idx === 0
                                ? "rgba(238,192,92,0.18)"
                                : "var(--nss-surface)",
                            color: idx === 0 ? "#EEC05C" : "var(--nss-text-muted)",
                          }}
                        >
                          #{idx + 1}
                        </span>
                        <span className="text-xs font-semibold">@{entry.username}</span>
                      </div>
                      <span className="font-mono-num text-xs font-semibold text-[var(--nss-text-muted)]">
                        {entry.value.toLocaleString("id-ID")}{" "}
                        {lbTab === "donate" ? "RBX" : "Likes"}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="rounded-2xl nss-inset p-5 text-center">
                    <p className="text-xs font-semibold">
                      Menunggu Sinkronisasi Heartbeat Server
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">
                      Peringkat Top Donate &amp; Top Like non-staff otomatis tampil saat server
                      NSS aktif.
                    </p>
                  </div>
                )}
              </div>

              <p className="mt-3 text-[11px] text-[var(--nss-text-muted)]">
                Sesuai aturan NSS: akun Staff (Developer–Guard) otomatis dikecualikan dari papan
                peringkat global.
              </p>
            </BentoCard>

            {/* Staff Web Control Gate Card */}
            <BentoCard className="lg:col-span-6 p-6" delay={0.16}>
              <div className="flex h-full flex-col justify-between gap-5">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-[#967DFF]" />
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                        Staff Command Center
                      </span>
                    </div>
                    <span className="rounded-full border border-[var(--nss-border)] bg-[var(--nss-inset)] px-2.5 py-0.5 font-mono-num text-[10px] text-[#44D298]">
                      2-STEP OAUTH GATE
                    </span>
                  </div>

                  <h3 className="mt-3 font-display text-xl font-bold tracking-tight">
                    Kontrol Map Langsung Khusus Staff Terdaftar
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--nss-text-muted)]">
                    Pengumuman global identik UI in-game, moderasi pemain live, kelola VIP/VVIP &amp;
                    20 Animasi Title, hingga katalog musik/dance — dilindungi verifikasi 2-tahap
                    Roblox OAuth 2.0.
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {([5, 4, 3, 2, 1] as RoleLevel[]).map((lvl) => (
                      <RoleBadge key={lvl} level={lvl} size="xs" showLevel />
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--nss-border)] pt-4">
                  <span className="font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                    Supabase RLS · Audit Trail Aktif
                  </span>
                  {initialUser ? (
                    <Link
                      href="/dashboard"
                      className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] px-4 text-xs font-semibold text-[var(--nss-accent-btn-fg)]"
                    >
                      <span>Buka Command Center</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    <RobloxButton
                      size="sm"
                      label="Login with Roblox"
                      onClick={() => setLoginModalOpen(true)}
                    />
                  )}
                </div>
              </div>
            </BentoCard>
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 5: PERATURAN MAP & KOMUNITAS 01–04 (#rules)              */}
        {/* ================================================================ */}
        <section id="rules" className="scroll-mt-24">
          <SectionHeader
            eyebrow="Aturan Resmi"
            title="Peraturan"
            accent="Map & Komunitas"
            subtitle="Demi menjaga kenyamanan, rasa hormat, dan kualitas lingkungan bermain di Nightfall Silent Slaughter, seluruh pemain dan Staff wajib mematuhi pedoman berikut."
          />

          <div className="space-y-4">
            {NSS_RULES.map((rule, idx) => (
              <BentoCard
                key={rule.num}
                className="p-6 transition-transform duration-200 hover:-translate-y-0.5"
                delay={idx * 0.05}
              >
                <div className="flex items-center gap-3.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#967DFF]/35 bg-[#967DFF]/12 font-mono-num text-xs font-bold text-[#967DFF]">
                    {rule.num}
                  </span>
                  <h3 className="font-display text-sm font-extrabold tracking-wide sm:text-base">
                    {rule.title}
                  </h3>
                </div>

                <ul className="mt-4 space-y-2.5 pl-1 sm:pl-12">
                  {rule.items.map((it) => (
                    <li
                      key={it.label}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--nss-text-muted)] sm:text-[13px]"
                    >
                      <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5CA0FF]" />
                      <span>
                        <strong className="font-semibold text-[var(--nss-text)]">
                          {it.label}:
                        </strong>{" "}
                        {it.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </BentoCard>
            ))}
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 6: BERGABUNG & AKSES RESMI (#contact)                    */}
        {/* ================================================================ */}
        <section id="contact" className="scroll-mt-24">
          <SectionHeader
            eyebrow="Komunitas Resmi"
            title="Bergabung dengan"
            accent="Nightfall Silent Slaughter"
            subtitle="Siap menjadi bagian dari komunitas NSS? Gabung grup Roblox resmi kami untuk membuka benefit VIP gratis dan langsung masuk ke map."
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left: Syarat & Ketentuan Bergabung (6 Cols) */}
            <BentoCard className="lg:col-span-6 p-6 sm:p-7" delay={0.04}>
              <h3 className="font-display text-lg font-bold tracking-tight">
                Syarat &amp; Ketentuan Bergabung
              </h3>
              <p className="mt-1 text-xs text-[var(--nss-text-muted)]">
                Terbuka untuk seluruh pemain Roblox yang ingin menikmati suasana hangat dan tertib
                bersama NSS.
              </p>

              <ul className="mt-5 space-y-3">
                {JOIN_REQUIREMENTS.map((req) => (
                  <li
                    key={req}
                    className="flex items-start gap-3 rounded-xl nss-inset px-3.5 py-2.5 text-xs leading-relaxed text-[var(--nss-text-muted)]"
                  >
                    <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#44D298]" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </BentoCard>

            {/* Right: Akses Resmi Roblox NSS & Play Experience (6 Cols) */}
            <BentoCard className="lg:col-span-6 p-6 sm:p-7" delay={0.08}>
              <div className="flex h-full flex-col justify-between gap-5">
                <div>
                  <h3 className="font-display text-lg font-bold tracking-tight">
                    Akses Resmi NSS di Roblox
                  </h3>
                  <p className="mt-1 text-xs text-[var(--nss-text-muted)]">
                    Pilih tautan resmi di bawah ini untuk bergabung ke Komunitas atau langsung
                    bermain.
                  </p>

                  <div className="mt-5 space-y-3">
                    <a
                      href={NSS_EXPERIENCE.groupUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-center justify-between rounded-2xl nss-inset p-4 transition-all hover:border-[#967DFF]/50"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[var(--nss-border-strong)] bg-black">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src="/images/nss-emblem.jpg"
                            alt="NSS Group"
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div>
                          <p className="text-sm font-bold transition-colors group-hover:text-[#967DFF]">
                            Komunitas Roblox NSS
                          </p>
                          <p className="mt-0.5 font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                            Group #{NSS_EXPERIENCE.groupId} · Gratis VIP Komunitas
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="h-4 w-4 text-[var(--nss-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>

                    <a
                      href={NSS_EXPERIENCE.playUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-center justify-between rounded-2xl nss-inset p-4 transition-all hover:border-[#44D298]/50"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#44D298]/35 bg-[#44D298]/12 text-[#44D298]">
                          <Gamepad2 className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold transition-colors group-hover:text-[#44D298]">
                            Play Experience — NSS
                          </p>
                          <p className="mt-0.5 font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                            Place #{NSS_EXPERIENCE.placeId} · {portfolio.onlinePlayers} Online
                          </p>
                        </div>
                      </div>
                      <ExternalLink className="h-4 w-4 text-[var(--nss-text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  </div>
                </div>

                <div className="space-y-2.5 border-t border-[var(--nss-border)] pt-4">
                  <a
                    href={NSS_EXPERIENCE.groupUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] text-xs font-semibold text-[var(--nss-accent-btn-fg)] transition-opacity hover:opacity-92"
                  >
                    <span>Gabung Komunitas Sekarang</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>

                  {!initialUser && (
                    <button
                      type="button"
                      onClick={() => setLoginModalOpen(true)}
                      className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] text-xs font-semibold text-[var(--nss-text-muted)] transition-colors hover:text-[var(--nss-text)]"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-[#967DFF]" />
                      <span>Khusus Staff Terdaftar · Masuk Command Center</span>
                    </button>
                  )}
                </div>
              </div>
            </BentoCard>
          </div>
        </section>

        {/* ================================================================ */}
        {/* FOOTER WITH BACK TO TOP                                          */}
        {/* ================================================================ */}
        <footer className="border-t border-[var(--nss-border)] pt-8">
          <div className="flex flex-col items-center gap-4 text-center">
            <a
              href="#home"
              aria-label="Kembali ke atas"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] text-[var(--nss-text-muted)] transition-all hover:-translate-y-0.5 hover:text-[var(--nss-text)]"
            >
              <ArrowUp className="h-4 w-4" />
            </a>

            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/nss-emblem.jpg"
                alt="NSS Crest"
                className="h-7 w-7 rounded-full border border-[var(--nss-border-strong)] object-cover"
              />
              <span className="font-display text-sm font-bold tracking-tight">
                Nightfall Silent Slaughter
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-4 font-mono-num text-[11px] text-[var(--nss-text-muted)]">
              <a
                href={NSS_EXPERIENCE.groupUrl}
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-[var(--nss-text)]"
              >
                KOMUNITAS ROBLOX
              </a>
              <span>·</span>
              <a
                href={NSS_EXPERIENCE.playUrl}
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-[var(--nss-text)]"
              >
                PLAY EXPERIENCE
              </a>
              <span>·</span>
              <Link href="/privacy" className="transition-colors hover:text-[var(--nss-text)]">
                PRIVASI
              </Link>
              <span>·</span>
              <Link href="/terms" className="transition-colors hover:text-[var(--nss-text)]">
                KETENTUAN
              </Link>
            </div>

            <p className="text-xs text-[var(--nss-text-muted)]">
              © {new Date().getFullYear()} Nightfall Silent Slaughter (NSS). Est. 02 Okt 2025.
            </p>
          </div>
        </footer>
      </main>

      {/* Modals */}
      <StaffLoginModal open={loginModalOpen} onClose={() => setLoginModalOpen(false)} />
      <StaffProfileModal member={selectedStaff} onClose={() => setSelectedStaff(null)} />
    </div>
  );
}
