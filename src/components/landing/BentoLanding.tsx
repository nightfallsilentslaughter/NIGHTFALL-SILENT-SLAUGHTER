"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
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
import { StaffProfileModal } from "@/components/landing/StaffProfileModal";
import { BentoCard, LUXURY_EASE } from "@/components/ui/BentoCard";
import { RobloxButton } from "@/components/ui/RobloxButton";
import {
  StudioDisplayName,
  StudioRoleBadge,
} from "@/components/ui/StudioAnimatedBadges";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NSS_EXPERIENCE, type RoleLevel } from "@/lib/nss-config";
import {
  STUDIO_ROLE_SHEETS,
  getStudioRoleSheet,
} from "@/lib/nss-studio-styles";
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
  "Menciptakan ruang hangout malam & club Roblox berkelas dengan estetika mewah, audio jernih, dan atmosfer yang nyaman.",
  "Menumbuhkan solidaritas sejati, rasa saling menghargai, serta ekosistem komunitas yang hangat tanpa drama maupun diskriminasi.",
  "Menghadirkan inovasi berkelanjutan: Auto-DJ lintas server, 20 Animasi Title 12 FPS, tarian/carry interaktif, hingga kontrol web fullstack.",
  "Menegakkan moderasi profesional, adil, dan transparan oleh jajaran Staff terverifikasi dari Guard hingga Developer.",
];

const NSS_ACTIVITIES = [
  {
    icon: Music2,
    accent: "#967DFF",
    bg: "/images/cards/bg_nss_electric_chrome.png",
    title: "Club Auto-DJ & Jukebox",
    desc: "Radio server tersinkronisasi real-time lintas seluruh pemain, antrian lagu bersama, dan request Audio ID custom.",
  },
  {
    icon: Sparkles,
    accent: "#FFC024",
    bg: "/images/cards/bg_royal_obsidian_gold.png",
    title: "20 Animasi Custom Title",
    desc: "Ekspresikan identitasmu lewat 20 Custom Title & 15 DisplayName animasi 12 FPS eksklusif di overhead dan chat.",
  },
  {
    icon: Gamepad2,
    accent: "#1EC8EB",
    bg: "/images/cards/bg_cyber_holo_grid.png",
    title: "Dance, Emote & Carry",
    desc: "Koleksi gerakan tarian R15/R6 sinkron serta beragam gaya gendong interaktif untuk momen seru bersama teman.",
  },
  {
    icon: Headphones,
    accent: "#44D298",
    bg: "/images/cards/bg_liquid_glass_aurora.png",
    title: "Hangout & Night Vibes",
    desc: "Atmosfer club malam eksklusif dengan tema Dark Matte & Pearl Alabaster iOS-smooth serta avatar spotlight.",
  },
  {
    icon: Crown,
    accent: "#28CD64",
    bg: "/images/cards/bg_emerald_carbon_luxury.png",
    title: "VIP Gratis & VVIP Eksklusif",
    desc: "Anggota Komunitas NSS otomatis memperoleh badge VIP gratis, ditambah akses penuh VVIP bagi pendukung setia.",
  },
  {
    icon: Radio,
    accent: "#FF2A38",
    bg: "/images/cards/bg_crimson_velvet_crystal.png",
    title: "Event & Broadcast Global",
    desc: "Siaran pengumuman resmi lintas server, papan peringkat Top Donate & Top Like non-staff, serta notifikasi live.",
  },
];

const NSS_RULES = [
  {
    num: "01",
    bg: "/images/cards/bg_chrome_gothic_chains.png",
    accent: "#967DFF",
    title: "KEANGGOTAAN & IDENTITAS KOMUNITAS",
    items: [
      {
        label: "Komunitas Resmi",
        text: "Bergabung ke Komunitas Roblox Nightfall Silent Slaughter (Group #1101887130) otomatis mengaktifkan benefit VIP Komunitas gratis.",
      },
      {
        label: "Hormati Jabatan Staff",
        text: "Dilarang keras mengaku sebagai Staff (Developer, Founder, Moderator, Admin, atau Guard) maupun meniru identitas pengelola resmi NSS.",
      },
      {
        label: "Tanggung Jawab Akun",
        text: "Setiap pemain bertanggung jawab penuh atas akun, perilaku, serta seluruh aktivitasnya di dalam map maupun komunitas.",
      },
    ],
  },
  {
    num: "02",
    bg: "/images/cards/bg_starlight_nebula_chrome.png",
    accent: "#1EC8EB",
    title: "ETIKA, SIKAP & KENYAMANAN BERSAMA",
    items: [
      {
        label: "Saling Menghargai",
        text: "Wajib menjaga tutur kata, merangkul pemain baru, dan menciptakan atmosfer hangout yang elegan, hangat, serta inklusif.",
      },
      {
        label: "Tanpa Drama & Toxic",
        text: "Dilarang memprovokasi keributan, bullying, pelecehan, ujaran kebencian, SARA, ataupun menyebarkan privasi pemain lain.",
      },
      {
        label: "Standar Komunitas Roblox",
        text: "Seluruh obrolan, Custom Title, dan interaksi wajib mematuhi aturan resmi Roblox (bebas NSFW dan kata kasar).",
      },
    ],
  },
  {
    num: "03",
    bg: "/images/cards/bg_emerald_carbon_luxury.png",
    accent: "#28CD64",
    title: "ATURAN BERMAIN, AUDIO & FAIR PLAY",
    items: [
      {
        label: "Anti-Cheat & Exploit",
        text: "Penggunaan script ilegal, exploit, bug abuse, atau aplikasi pihak ketiga yang merusak kenyamanan server langsung ditindak tegas.",
      },
      {
        label: "Audio & Musik Tertib",
        text: "Dilarang menyalahgunakan request Audio ID yang bising ekstrem atau mengganggu kenyamanan seluruh pemain di server.",
      },
      {
        label: "Bebas Spam & Promosi",
        text: "Dilarang melakukan spam chat, mempromosikan server lain, atau menyebarkan tautan eksternal di dalam permainan.",
      },
    ],
  },
  {
    num: "04",
    bg: "/images/cards/bg_crimson_velvet_crystal.png",
    accent: "#FF2A38",
    title: "SISTEM PERINGATAN & SANKSI STAFF",
    items: [
      {
        label: "Peringatan Bertahap",
        text: "Pelanggaran ringan diberikan Warn tercatat, pembatasan gerak sementara (Freeze/Jail), atau pembinaan langsung oleh Staff bertugas.",
      },
      {
        label: "Kick & Ban Resmi",
        text: "Pelanggaran berulang atau berat (Exploit, SARA, pelecehan, penghinaan berat) dikenakan Kick hingga Ban resmi lintas server.",
      },
      {
        label: "Audit Transparan",
        text: "Seluruh tindakan moderasi Staff tercatat permanen di Audit Trail Web Control NSS demi keadilan dan integritas komunitas.",
      },
    ],
  },
];

const JOIN_REQUIREMENTS = [
  "Memiliki akun Roblox aktif dan mematuhi seluruh Standar Komunitas Roblox.",
  "Menjunjung tinggi sikap ramah, berkelas, saling menghormati, serta bebas drama.",
  "Bergabung ke Komunitas Roblox Nightfall Silent Slaughter untuk membuka VIP gratis.",
  "Siap mengikuti aturan map dan menghormati keputusan jajaran Staff yang bertugas.",
  "Menjaga fair play tanpa exploit, cheat, ataupun spam di dalam server.",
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
    <motion.div
      initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, amount: 0.35 }}
      transition={{ duration: 0.7, ease: LUXURY_EASE }}
      className="mb-8 flex flex-col items-center text-center"
    >
      <span className="inline-flex items-center gap-2 rounded-[6px] border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] px-3.5 py-1 font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.24em] text-[#EEC05C]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#EEC05C]" />
        {eyebrow}
      </span>
      <h2 className="mt-4 font-luxury text-2xl font-bold tracking-[0.02em] sm:text-4xl">
        {title}{" "}
        <span className="nss-luxury-text">{accent}</span>
      </h2>
      <div className="mt-4 h-[1.5px] w-24 bg-gradient-to-r from-transparent via-[#EEC05C]/80 to-transparent" />
      {subtitle && (
        <p className="mt-4 max-w-2xl text-xs leading-relaxed text-[var(--nss-text-muted)] sm:text-sm">
          {subtitle}
        </p>
      )}
    </motion.div>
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
  const [introVisible, setIntroVisible] = useState(true);

  // Brief cinematic opening curtain on initial page visit
  useEffect(() => {
    const timer = setTimeout(() => setIntroVisible(false), 780);
    return () => clearTimeout(timer);
  }, []);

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

  // Scroll-spy for active navbar highlight
  useEffect(() => {
    const ids = NAV_LINKS.map((l) => l.id);
    const onScroll = () => {
      const y = window.scrollY + 160;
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
      {/* ================================================================== */}
      {/* CINEMATIC LUXURY OPENING REVEAL                                    */}
      {/* ================================================================== */}
      <AnimatePresence>
        {introVisible && (
          <motion.div
            key="nss-intro-curtain"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.55, ease: LUXURY_EASE } }}
            onClick={() => setIntroVisible(false)}
            className="fixed inset-0 z-50 flex cursor-pointer flex-col items-center justify-center bg-[#09090b]"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.86, filter: "blur(8px)" }}
              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, scale: 1.06, filter: "blur(6px)" }}
              transition={{ duration: 0.55, ease: LUXURY_EASE }}
              className="flex flex-col items-center gap-4 text-center"
            >
              <div className="h-24 w-24 overflow-hidden rounded-full border border-[#EEC05C]/45 bg-black p-1 shadow-[0_0_55px_rgba(92,160,255,0.35)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/nss-emblem.jpg"
                  alt="NSS"
                  className="h-full w-full rounded-full object-cover"
                />
              </div>
              <p className="font-luxury text-lg font-bold tracking-[0.26em] text-white/95">
                NIGHTFALL SILENT SLAUGHTER
              </p>
              <div className="h-[1px] w-28 bg-gradient-to-r from-transparent via-[#EEC05C] to-transparent" />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================================================================== */}
      {/* STICKY FLOATING SHARP-LUXURY NAVBAR                                */}
      {/* ================================================================== */}
      <header className="fixed inset-x-0 top-0 z-40 px-4 pt-3.5 sm:px-6">
        <div className="mx-auto flex max-w-[1260px] items-center justify-between rounded-[10px] border border-[var(--nss-border)] bg-[var(--nss-surface)]/82 px-4 py-2.5 backdrop-blur-xl shadow-md">
          <a href="#home" className="group flex items-center gap-3">
            <div className="relative h-9 w-9 shrink-0 rounded-full bg-black p-[1.5px] ring-1 ring-[var(--nss-border-strong)] transition-transform duration-300 group-hover:scale-105">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/nss-emblem.jpg"
                alt="NSS Crest"
                className="h-full w-full rounded-full object-cover"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#44D298] ring-2 ring-[var(--nss-surface)]" />
            </div>
            <div className="hidden sm:block">
              <p className="font-luxury text-xs font-bold leading-none tracking-[0.12em]">
                NIGHTFALL SILENT SLAUGHTER
              </p>
              <p className="mt-1 font-mono-num text-[10px] tracking-[0.14em] text-[var(--nss-text-muted)]">
                OFFICIAL PORTFOLIO · MAP CONTROL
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
                  className={`rounded-[6px] px-3 py-1.5 text-xs font-semibold tracking-wide transition-all duration-200 ${
                    isActive
                      ? "border border-[#EEC05C]/30 bg-[#EEC05C]/12 text-[#EEC05C]"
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
                className="nss-btn-sheen inline-flex h-9 items-center gap-2 rounded-[7px] bg-[var(--nss-accent-btn-bg)] px-3.5 text-xs font-semibold text-[var(--nss-accent-btn-fg)]"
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

      {/* ================================================================== */}
      {/* SECTION 1: FULL-BLEED HORIZONTAL THUMBNAIL HERO (#home)            */}
      {/* ================================================================== */}
      <section
        id="home"
        className="relative flex min-h-[92vh] w-full flex-col justify-end overflow-hidden border-b border-[var(--nss-border)] pt-24 pb-12"
      >
        {/* Full-Bleed Horizontal NSS Crowned Banner Background */}
        <div aria-hidden className="pointer-events-none absolute inset-0 z-0 bg-[#05060a]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/nss-banner.jpg"
            alt=""
            className="h-full w-full object-cover object-center opacity-58 scale-[1.03] transition-transform duration-1000"
          />
          {/* Deep Luxury Obsidian Vignettes */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#08090d]/85 via-[#08090d]/45 to-[var(--nss-canvas)]" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_18%,rgba(6,7,10,0.88)_100%)]" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[1260px] px-4 sm:px-6">
          {/* Centerpiece Hero Content */}
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.85, delay: 0.25, ease: LUXURY_EASE }}
              className="animate-nss-float h-24 w-24 rounded-full border-2 border-[#EEC05C]/50 bg-black/90 p-1 shadow-[0_0_55px_rgba(92,160,255,0.38)] sm:h-28 sm:w-28"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/nss-emblem.jpg"
                alt="Nightfall Silent Slaughter Crest"
                className="h-full w-full rounded-full object-cover"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.36, ease: LUXURY_EASE }}
              className="mt-6 inline-flex items-center gap-2.5 rounded-[6px] border border-white/15 bg-black/55 px-3.5 py-1.5 font-mono-num text-[11px] font-medium tracking-[0.18em] text-white/90 backdrop-blur-md"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#44D298] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#44D298]" />
              </span>
              <span>EST. {portfolio.foundedDate} · OFFICIAL ROBLOX EXPERIENCE</span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              transition={{ duration: 0.85, delay: 0.46, ease: LUXURY_EASE }}
              className="mt-5 font-luxury text-4xl font-extrabold leading-[1.08] tracking-[0.04em] text-white drop-shadow-[0_6px_30px_rgba(0,0,0,0.85)] sm:text-6xl"
            >
              <span className="nss-luxury-text">NIGHTFALL</span>{" "}
              <span className="text-white">SILENT SLAUGHTER</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.56, ease: LUXURY_EASE }}
              className="mt-3 font-mono-num text-xs font-semibold uppercase tracking-[0.34em] text-[#EEC05C] sm:text-sm"
            >
              Solidaritas · Estetika · Dominasi
            </motion.p>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.64, ease: LUXURY_EASE }}
              className="mt-4 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-[15px]"
            >
              Ruang hangout malam dan pengalaman sosial kelas atas di Roblox — memadukan atmosfer
              club mewah, musik Auto-DJ lintas server, 20 Animasi Title 12 FPS, serta tata kelola
              Staff real-time secara penuh.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.75, delay: 0.74, ease: LUXURY_EASE }}
              className="mt-7 flex flex-wrap items-center justify-center gap-3"
            >
              <a
                href={NSS_EXPERIENCE.playUrl}
                target="_blank"
                rel="noreferrer"
                className="nss-btn-sheen inline-flex h-12 items-center gap-2.5 rounded-[8px] bg-white px-6 text-xs font-bold tracking-wide text-[#0d0d0f] shadow-[0_12px_35px_-8px_rgba(255,255,255,0.45)]"
              >
                <Gamepad2 className="h-4 w-4" />
                <span>Mainkan Map NSS</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-70" />
              </a>

              <a
                href="#staff"
                className="nss-btn-sheen inline-flex h-12 items-center gap-2 rounded-[8px] border border-white/25 bg-black/55 px-5 text-xs font-semibold tracking-wide text-white backdrop-blur-md hover:border-[#EEC05C]/60"
              >
                <span>Lihat Struktur Staff</span>
                <ArrowDown className="h-3.5 w-3.5" />
              </a>

              {initialUser ? (
                <Link
                  href="/dashboard"
                  className="nss-btn-sheen inline-flex h-12 items-center gap-2 rounded-[8px] border border-[#EEC05C]/50 bg-[#EEC05C]/15 px-5 text-xs font-semibold text-[#EEC05C] backdrop-blur-md"
                >
                  <Terminal className="h-3.5 w-3.5" />
                  <span>Command Center (@{initialUser.username})</span>
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => setLoginModalOpen(true)}
                  className="nss-btn-sheen inline-flex h-12 cursor-pointer items-center gap-2 rounded-[8px] border border-[#967DFF]/50 bg-[#967DFF]/18 px-5 text-xs font-semibold text-white backdrop-blur-md hover:border-[#967DFF]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#C4B5FD]" />
                  <span>Portal Staff (Login Roblox)</span>
                </button>
              )}

              {allowLocalDevLogin && !initialUser && (
                <button
                  type="button"
                  onClick={handleLocalDevPreview}
                  disabled={devLoading}
                  className="nss-btn-sheen inline-flex h-12 cursor-pointer items-center gap-1.5 rounded-[8px] border border-white/20 bg-black/50 px-4 text-xs font-semibold text-white/80 backdrop-blur-md"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{devLoading ? "..." : "Dev Preview"}</span>
                </button>
              )}
            </motion.div>
          </div>

          {/* Below-Hero Live Telemetry Bento Strip (Sharp-Luxury Cards with Dark Imagery) */}
          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-12">
            <BentoCard
              className="md:col-span-5 p-5"
              bgImage="/images/cards/bg_liquid_glass_aurora.png"
              bgOpacity={0.22}
              accentColor="#44D298"
              delay={0.08}
              scrollReveal={false}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#44D298]" />
                  <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--nss-text-muted)]">
                    Live Server Pulse
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-[5px] border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-2 py-0.5 font-mono-num text-[10px]">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      portfolio.bridgeConnected ? "bg-[#44D298]" : "bg-[#EEC05C]"
                    }`}
                  />
                  {portfolio.bridgeConnected ? "LIVE SYNC" : "STANDBY"}
                </span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2.5">
                <div className="rounded-[7px] nss-inset p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[var(--nss-text-muted)]">
                    Online
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-bold">
                    {portfolio.onlinePlayers}
                  </p>
                </div>
                <div className="rounded-[7px] nss-inset p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[var(--nss-text-muted)]">
                    Server
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-bold">
                    {portfolio.activeServers}
                  </p>
                </div>
                <div className="rounded-[7px] nss-inset p-3">
                  <p className="text-[10px] uppercase tracking-wider text-[var(--nss-text-muted)]">
                    Member
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-bold text-[#44D298]">
                    {portfolio.groupMemberCount ?? "—"}
                  </p>
                </div>
              </div>
            </BentoCard>

            <BentoCard
              className="md:col-span-4 p-5"
              bgImage="/images/cards/bg_starlight_nebula_chrome.png"
              bgOpacity={0.26}
              accentColor="#967DFF"
              delay={0.14}
              scrollReveal={false}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Disc3 className="h-4 w-4 animate-spin text-[#967DFF] [animation-duration:7s]" />
                  <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--nss-text-muted)]">
                    Club Auto-DJ Live
                  </span>
                </div>
                <div className="flex h-4 items-end gap-[3px]">
                  <span className="h-full w-[2.5px] origin-bottom rounded-full bg-[#967DFF] animate-eq-1" />
                  <span className="h-full w-[2.5px] origin-bottom rounded-full bg-[#5CA0FF] animate-eq-2" />
                  <span className="h-full w-[2.5px] origin-bottom rounded-full bg-[#44D298] animate-eq-3" />
                  <span className="h-full w-[2.5px] origin-bottom rounded-full bg-[#EEC05C] animate-eq-4" />
                  <span className="h-full w-[2.5px] origin-bottom rounded-full bg-[#FF2A38] animate-eq-5" />
                </div>
              </div>
              <div className="mt-4 rounded-[7px] nss-inset p-3.5">
                <p className="truncate font-display text-sm font-bold tracking-tight">
                  {portfolio.nowPlaying?.title || "Nightfall Midnight Pulse"}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[var(--nss-text-muted)]">
                  {portfolio.nowPlaying?.artist || "NSS Server Auto-DJ"} ·{" "}
                  {portfolio.nowPlaying?.collectionName || "Electro Club & Dance"}
                </p>
              </div>
            </BentoCard>

            <BentoCard
              className="md:col-span-3 p-5"
              bgImage="/images/cards/bg_royal_obsidian_gold.png"
              bgOpacity={0.26}
              accentColor="#EEC05C"
              delay={0.2}
              scrollReveal={false}
            >
              <div className="flex h-full flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--nss-text-muted)]">
                    Identitas NSS
                  </span>
                  <Crown className="h-4 w-4 text-[#EEC05C]" />
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-[var(--nss-text-muted)]">Staff Aktif</span>
                    <span className="font-mono-num font-bold">{portfolio.staffMembers.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--nss-text-muted)]">Berdiri Sejak</span>
                    <span className="font-mono-num font-bold text-[#EEC05C]">
                      {portfolio.foundedDate}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--nss-text-muted)]">Group ID</span>
                    <span className="font-mono-num font-semibold">
                      #{NSS_EXPERIENCE.groupId}
                    </span>
                  </div>
                </div>
              </div>
            </BentoCard>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* MAIN CONTENT SECTIONS WITH STAGGERED LUXURY SCROLL REVEALS         */}
      {/* ================================================================== */}
      <main className="relative z-10 mx-auto max-w-[1260px] space-y-24 px-4 pb-16 pt-20 sm:px-6">
        {/* ================================================================ */}
        {/* SECTION 2: TENTANG KAMI — VISI, MISI & 4 STATISTIK (#about)      */}
        {/* ================================================================ */}
        <section id="about" className="scroll-mt-24">
          <SectionHeader
            eyebrow="Tentang Kami"
            title="Filosofi &"
            accent="Nightfall Silent Slaughter"
            subtitle="Lebih dari sekadar tempat bermain — NSS hadir sebagai ruang hangout malam prestisius dengan estetika modern, fitur interaktif kelas atas, serta komunitas yang solid."
          />

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <BentoCard
              className="p-6 sm:p-8"
              bgImage="/images/cards/bg_royal_obsidian_gold.png"
              bgOpacity={0.24}
              accentColor="#EEC05C"
              delay={0.05}
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-[7px] border border-[#EEC05C]/40 bg-[#EEC05C]/12 font-luxury text-lg font-extrabold text-[#EEC05C]">
                  V
                </div>
                <div>
                  <h3 className="font-luxury text-xl font-bold tracking-wide">Visi</h3>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--nss-text-muted)]">
                    Arah &amp; Identitas Jangka Panjang
                  </p>
                </div>
              </div>
              <p className="mt-5 text-sm leading-relaxed text-[var(--nss-text-muted)]">
                Menjadi komunitas dan destinasi hangout malam paling elegan, solid, dan berwibawa
                di Roblox Indonesia — tempat setiap anggota merasakan kualitas visual kelas atas,
                alunan musik club berkarakter, serta tata kelola Staff yang adil dan profesional.
              </p>
            </BentoCard>

            <BentoCard
              className="p-6 sm:p-8"
              bgImage="/images/cards/bg_nss_electric_chrome.png"
              bgOpacity={0.24}
              accentColor="#5CA0FF"
              delay={0.14}
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-11 w-11 items-center justify-center rounded-[7px] border border-[#5CA0FF]/40 bg-[#5CA0FF]/12 font-luxury text-lg font-extrabold text-[#5CA0FF]">
                  M
                </div>
                <div>
                  <h3 className="font-luxury text-xl font-bold tracking-wide">Misi</h3>
                  <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--nss-text-muted)]">
                    Komitmen Nyata di Dalam Map
                  </p>
                </div>
              </div>
              <ul className="mt-5 space-y-2.5 text-xs leading-relaxed text-[var(--nss-text-muted)] sm:text-[13px]">
                {NSS_MISSIONS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5CA0FF]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </BentoCard>
          </div>

          {/* 4 Staggered Stat Cards */}
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              {
                label: "Total Member",
                val:
                  portfolio.groupMemberCount !== null
                    ? portfolio.groupMemberCount.toLocaleString("id-ID")
                    : "—",
                sub: "Komunitas Roblox NSS",
                icon: Users,
                color: "#44D298",
                bg: "/images/cards/bg_emerald_carbon_luxury.png",
              },
              {
                label: "Tanggal Berdiri",
                val: portfolio.foundedDate,
                sub: "02 / 10 / 2025",
                icon: Calendar,
                color: "#EEC05C",
                bg: "/images/cards/bg_royal_obsidian_gold.png",
              },
              {
                label: "Staff Aktif",
                val: String(portfolio.staffMembers.length),
                sub: "Sinkron Live dari Map",
                icon: Shield,
                color: "#FF2A38",
                bg: "/images/cards/bg_crimson_velvet_crystal.png",
              },
              {
                label: "Pemain Online",
                val: String(portfolio.onlinePlayers),
                sub: `${portfolio.activeServers} Server Aktif`,
                icon: Activity,
                color: "#1EC8EB",
                bg: "/images/cards/bg_cyber_holo_grid.png",
              },
            ].map((st, idx) => (
              <BentoCard
                key={st.label}
                className="p-5 text-center"
                bgImage={st.bg}
                bgOpacity={0.2}
                accentColor={st.color}
                delay={idx * 0.09}
              >
                <div className="mx-auto inline-flex items-center gap-1.5 font-mono-num text-[10.5px] font-semibold uppercase tracking-[0.15em] text-[var(--nss-text-muted)]">
                  <st.icon className="h-3.5 w-3.5" style={{ color: st.color }} />
                  <span>{st.label}</span>
                </div>
                <p className="mt-2.5 font-mono-num text-2xl font-extrabold tracking-tight sm:text-3xl">
                  {st.val}
                </p>
                <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">{st.sub}</p>
              </BentoCard>
            ))}
          </div>
        </section>

        {/* ================================================================ */}
        {/* SECTION 3: STRUKTUR STAFF — 12 FPS ROBLOX STUDIO BADGES (#staff) */}
        {/* ================================================================ */}
        <section id="staff" className="scroll-mt-24">
          <SectionHeader
            eyebrow="Jajaran Pengelola"
            title="Struktur"
            accent="Organisasi & Staff"
            subtitle="Tampilan Role Animasi 12 FPS & Background DisplayName disinkronkan 100% langsung dari Roblox Studio dan DataStore map NSS. Klik kartu Staff untuk detail lengkap."
          />

          {/* Interactive Sharp-Luxury Role Filter Bar */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.55, ease: LUXURY_EASE }}
            className="mb-6 flex flex-wrap items-center justify-center gap-2"
          >
            {ROLE_FILTERS.map((f) => {
              const active = staffFilter === f.level;
              const count = roleCounts[f.level] ?? 0;
              const sheet = f.level === "ALL" ? null : STUDIO_ROLE_SHEETS[f.level as 1 | 2 | 3 | 4 | 5];
              return (
                <button
                  key={String(f.level)}
                  type="button"
                  onClick={() => setStaffFilter(f.level)}
                  className="nss-btn-sheen inline-flex cursor-pointer items-center gap-2 rounded-[7px] border px-3.5 py-2 text-xs font-semibold tracking-wide"
                  style={{
                    borderColor: active
                      ? sheet
                        ? sheet.accentGlow
                        : "var(--nss-border-strong)"
                      : "var(--nss-border)",
                    backgroundColor: active
                      ? sheet
                        ? `${sheet.accentGlow}22`
                        : "var(--nss-accent-btn-bg)"
                      : "var(--nss-surface)",
                    color: active
                      ? sheet
                        ? sheet.top
                        : "var(--nss-accent-btn-fg)"
                      : "var(--nss-text-muted)",
                  }}
                >
                  <span>{f.label}</span>
                  <span className="rounded-[4px] bg-black/20 px-1.5 py-0.5 font-mono-num text-[10px]">
                    {count}
                  </span>
                </button>
              );
            })}
          </motion.div>

          {/* 4-Column Staggered Staff Cards with Authentic 12 FPS Studio Badges */}
          {filteredStaff.length === 0 ? (
            <BentoCard className="p-8 text-center" interactive={false}>
              <p className="text-sm font-semibold">
                Belum ada Staff pada kategori jabatan ini.
              </p>
              <p className="mt-1 text-xs text-[var(--nss-text-muted)]">
                Setiap Staff baru yang ditambahkan di map otomatis tampil di sini lengkap dengan
                animasi 12 FPS-nya.
              </p>
            </BentoCard>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredStaff.map((member, idx) => {
                const roleSheet = getStudioRoleSheet(member.roleLevel);
                return (
                  <motion.button
                    key={member.userId}
                    type="button"
                    onClick={() => setSelectedStaff(member)}
                    initial={{ opacity: 0, y: 24, scale: 0.97, filter: "blur(6px)" }}
                    whileInView={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                    viewport={{ once: true, amount: 0.18 }}
                    transition={{
                      duration: 0.65,
                      delay: (idx % 4) * 0.08,
                      ease: LUXURY_EASE,
                    }}
                    className="nss-bento group relative flex w-full cursor-pointer items-center gap-3.5 overflow-hidden rounded-[10px] p-4 text-left hover:-translate-y-1 active:scale-[0.98]"
                  >
                    {/* Curated Role-Matched Luxury Card Background */}
                    {roleSheet?.cardBg && (
                      <div aria-hidden className="pointer-events-none absolute inset-0 z-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={roleSheet.cardBg}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover opacity-22 transition-transform duration-700 group-hover:scale-108 group-hover:opacity-34"
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-[var(--nss-surface)]/92 via-[var(--nss-surface)]/80 to-[var(--nss-surface)]/55" />
                      </div>
                    )}

                    {/* Top Specular Accent Line */}
                    <div
                      aria-hidden
                      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-px opacity-55 transition-opacity group-hover:opacity-100"
                      style={{
                        background: `linear-gradient(90deg, transparent, ${
                          roleSheet?.accentGlow || "#967DFF"
                        }, transparent)`,
                      }}
                    />

                    {/* Roblox Headshot Avatar */}
                    <div
                      className="relative z-10 h-16 w-16 shrink-0 overflow-hidden rounded-[8px] border bg-[var(--nss-inset)] shadow-md"
                      style={{
                        borderColor: `${roleSheet?.accentGlow || "#967DFF"}66`,
                      }}
                    >
                      {member.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={member.avatarUrl}
                          alt={member.displayName}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center font-luxury text-base font-bold">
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

                    {/* Studio 12 FPS DisplayName + Username + Studio 12 FPS Role Badge */}
                    <div className="relative z-10 min-w-0 flex-1">
                      <div className="max-w-full overflow-hidden">
                        <StudioDisplayName
                          name={member.displayName}
                          dnBgSheet={member.dnBgSheet}
                          size="card"
                        />
                      </div>
                      <p className="mt-0.5 truncate font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                        @{member.username}
                      </p>
                      <div className="mt-2">
                        <StudioRoleBadge level={member.roleLevel} height={24} />
                      </div>
                    </div>

                    <ArrowUpRight className="relative z-10 h-4 w-4 shrink-0 text-[var(--nss-text-muted)] opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                  </motion.button>
                );
              })}
            </div>
          )}
        </section>

        {/* ================================================================ */}
        {/* SECTION 4: AKTIVITAS, FITUR MEWAH & LEADERBOARD (#activities)    */}
        {/* ================================================================ */}
        <section id="activities" className="scroll-mt-24">
          <SectionHeader
            eyebrow="Pengalaman Eksklusif"
            title="Fitur & Aktivitas"
            accent="di Dalam Map"
            subtitle="Setiap detail di dalam Nightfall Silent Slaughter dirancang penuh estetika — mulai dari sistem audio club, animasi title 12 FPS, hingga papan peringkat global."
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {NSS_ACTIVITIES.map((act, idx) => (
              <BentoCard
                key={act.title}
                className="p-6 hover:-translate-y-1"
                bgImage={act.bg}
                bgOpacity={0.28}
                accentColor={act.accent}
                delay={(idx % 3) * 0.09}
              >
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-[8px] border backdrop-blur-sm"
                    style={{
                      backgroundColor: `${act.accent}1f`,
                      borderColor: `${act.accent}48`,
                      color: act.accent,
                    }}
                  >
                    <act.icon className="h-5 w-5" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-[var(--nss-text-muted)] opacity-50 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </div>
                <h3 className="mt-5 font-luxury text-base font-bold tracking-wide">
                  {act.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[var(--nss-text-muted)]">
                  {act.desc}
                </p>
              </BentoCard>
            ))}
          </div>

          {/* Live Global Leaderboard + Fullstack Staff Portal Bento Row */}
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <BentoCard
              className="lg:col-span-6 p-6"
              bgImage="/images/cards/bg_royal_obsidian_gold.png"
              bgOpacity={0.2}
              accentColor="#EEC05C"
              delay={0.08}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {lbTab === "donate" ? (
                    <Crown className="h-4 w-4 text-[#EEC05C]" />
                  ) : (
                    <Heart className="h-4 w-4 text-[#FF6EC7]" />
                  )}
                  <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--nss-text-muted)]">
                    Global Leaderboard Map
                  </span>
                </div>
                <div className="flex rounded-[7px] border border-[var(--nss-border)] bg-[var(--nss-inset)] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setLbTab("donate")}
                    className={`cursor-pointer rounded-[5px] px-2.5 py-1 font-semibold transition-colors ${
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
                    className={`cursor-pointer rounded-[5px] px-2.5 py-1 font-semibold transition-colors ${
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
                      className="flex items-center justify-between rounded-[7px] nss-inset px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded-[5px] font-mono-num text-xs font-bold"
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
                  <div className="rounded-[8px] nss-inset p-5 text-center">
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

            <BentoCard
              className="lg:col-span-6 p-6"
              bgImage="/images/cards/bg_starlight_nebula_chrome.png"
              bgOpacity={0.26}
              accentColor="#967DFF"
              delay={0.16}
            >
              <div className="flex h-full flex-col justify-between gap-5">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Lock className="h-4 w-4 text-[#967DFF]" />
                      <span className="font-mono-num text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--nss-text-muted)]">
                        Staff Command Center
                      </span>
                    </div>
                    <span className="rounded-[5px] border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-2.5 py-0.5 font-mono-num text-[10px] text-[#44D298]">
                      2-STEP OAUTH GATE
                    </span>
                  </div>

                  <h3 className="mt-3 font-luxury text-xl font-bold tracking-wide">
                    Kendali Map Penuh Khusus Staff
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--nss-text-muted)]">
                    Pengumuman global identik UI in-game, moderasi pemain live, manajemen Staff,
                    VIP/VVIP &amp; 20 Animasi Title, hingga katalog musik/dance — dilindungi
                    verifikasi 2-tahap Roblox OAuth 2.0.
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <StudioRoleBadge level={5} height={22} />
                    <StudioRoleBadge level={4} height={22} />
                    <StudioRoleBadge level={3} height={22} />
                    <StudioRoleBadge level={2} height={22} />
                    <StudioRoleBadge level={1} height={22} />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--nss-border)] pt-4">
                  <span className="inline-flex items-center gap-1.5 font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                    <Zap className="h-3.5 w-3.5 text-[#EEC05C]" />
                    <span>Supabase RLS · Audit Trail Aktif</span>
                  </span>
                  {initialUser ? (
                    <Link
                      href="/dashboard"
                      className="nss-btn-sheen inline-flex h-10 items-center gap-2 rounded-[7px] bg-[var(--nss-accent-btn-bg)] px-4 text-xs font-semibold text-[var(--nss-accent-btn-fg)]"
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
            eyebrow="Kode Etik Resmi"
            title="Peraturan"
            accent="Map & Komunitas"
            subtitle="Pedoman resmi demi menjaga keharmonisan, rasa hormat, dan kualitas suasana bermain di Nightfall Silent Slaughter."
          />

          <div className="space-y-4">
            {NSS_RULES.map((rule, idx) => (
              <BentoCard
                key={rule.num}
                className="p-6 hover:-translate-y-0.5"
                bgImage={rule.bg}
                bgOpacity={0.18}
                accentColor={rule.accent}
                delay={idx * 0.08}
              >
                <div className="flex items-center gap-3.5">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[7px] border font-mono-num text-xs font-bold"
                    style={{
                      borderColor: `${rule.accent}55`,
                      backgroundColor: `${rule.accent}1a`,
                      color: rule.accent,
                    }}
                  >
                    {rule.num}
                  </span>
                  <h3 className="font-luxury text-sm font-bold tracking-[0.06em] sm:text-base">
                    {rule.title}
                  </h3>
                </div>

                <ul className="mt-4 space-y-2.5 pl-1 sm:pl-12">
                  {rule.items.map((it) => (
                    <li
                      key={it.label}
                      className="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--nss-text-muted)] sm:text-[13px]"
                    >
                      <ChevronRight
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        style={{ color: rule.accent }}
                      />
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
        {/* SECTION 6: BERGABUNG & AKSES RESMI ROBLOX (#contact)             */}
        {/* ================================================================ */}
        <section id="contact" className="scroll-mt-24">
          <SectionHeader
            eyebrow="Komunitas Resmi"
            title="Bergabung Bersama"
            accent="Nightfall Silent Slaughter"
            subtitle="Jadilah bagian dari keluarga besar NSS. Gabung Komunitas Roblox resmi kami untuk membuka benefit VIP gratis dan langsung masuk ke pengalaman malam NSS."
          />

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <BentoCard
              className="lg:col-span-6 p-6 sm:p-8"
              bgImage="/images/cards/bg_chrome_gothic_chains.png"
              bgOpacity={0.2}
              accentColor="#44D298"
              delay={0.06}
            >
              <h3 className="font-luxury text-lg font-bold tracking-wide">
                Syarat &amp; Ketentuan Bergabung
              </h3>
              <p className="mt-1.5 text-xs text-[var(--nss-text-muted)]">
                Terbuka bagi seluruh pemain Roblox yang ingin menikmati suasana hangat, tertib, dan
                estetis bersama NSS.
              </p>

              <ul className="mt-5 space-y-2.5">
                {JOIN_REQUIREMENTS.map((req) => (
                  <li
                    key={req}
                    className="flex items-start gap-3 rounded-[7px] nss-inset px-3.5 py-2.5 text-xs leading-relaxed text-[var(--nss-text-muted)]"
                  >
                    <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#44D298]" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </BentoCard>

            <BentoCard
              className="lg:col-span-6 p-6 sm:p-8"
              bgImage="/images/cards/bg_royal_obsidian_gold.png"
              bgOpacity={0.22}
              accentColor="#EEC05C"
              delay={0.14}
            >
              <div className="flex h-full flex-col justify-between gap-5">
                <div>
                  <h3 className="font-luxury text-lg font-bold tracking-wide">
                    Akses Resmi NSS di Roblox
                  </h3>
                  <p className="mt-1.5 text-xs text-[var(--nss-text-muted)]">
                    Akses langsung Komunitas Roblox dan Experience resmi Nightfall Silent Slaughter.
                  </p>

                  <div className="mt-5 space-y-3">
                    <a
                      href={NSS_EXPERIENCE.groupUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="nss-btn-sheen group flex items-center justify-between rounded-[8px] nss-inset p-4 hover:border-[#EEC05C]/55"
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
                          <p className="font-display text-sm font-bold transition-colors group-hover:text-[#EEC05C]">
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
                      className="nss-btn-sheen group flex items-center justify-between rounded-[8px] nss-inset p-4 hover:border-[#44D298]/55"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[7px] border border-[#44D298]/40 bg-[#44D298]/12 text-[#44D298]">
                          <Gamepad2 className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-display text-sm font-bold transition-colors group-hover:text-[#44D298]">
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
                    className="nss-btn-sheen inline-flex h-11 w-full items-center justify-center gap-2 rounded-[7px] bg-[var(--nss-accent-btn-bg)] text-xs font-bold tracking-wide text-[var(--nss-accent-btn-fg)]"
                  >
                    <span>Gabung Komunitas Sekarang</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>

                  {!initialUser && (
                    <button
                      type="button"
                      onClick={() => setLoginModalOpen(true)}
                      className="nss-btn-sheen inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[7px] border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] text-xs font-semibold text-[var(--nss-text-muted)] hover:text-[var(--nss-text)]"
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
        {/* FOOTER WITH SMOOTH BACK TO TOP                                   */}
        {/* ================================================================ */}
        <footer className="border-t border-[var(--nss-border)] pt-10">
          <div className="flex flex-col items-center gap-4 text-center">
            <a
              href="#home"
              aria-label="Kembali ke atas"
              className="nss-btn-sheen inline-flex h-10 w-10 items-center justify-center rounded-[7px] border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] text-[var(--nss-text-muted)] hover:text-[var(--nss-text)]"
            >
              <ArrowUp className="h-4 w-4" />
            </a>

            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/nss-emblem.jpg"
                alt="NSS Crest"
                className="h-7 w-7 rounded-full border border-[#EEC05C]/40 object-cover"
              />
              <span className="font-luxury text-sm font-bold tracking-[0.14em]">
                NIGHTFALL SILENT SLAUGHTER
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
