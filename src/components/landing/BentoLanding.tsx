"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Crown,
  Disc3,
  ExternalLink,
  Heart,
  Lock,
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
import { BentoCard, IOS_SPRING } from "@/components/ui/BentoCard";
import { NssSwitch } from "@/components/ui/NssSwitch";
import { RobloxButton } from "@/components/ui/RobloxButton";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { NSS_EXPERIENCE, ROLES, type RoleLevel } from "@/lib/nss-config";
import { getSupabaseBrowser } from "@/lib/supabase-browser";
import type { StaffSessionUser } from "@/lib/session";

interface TelemetryState {
  onlinePlayers: number;
  activeServers: number;
  nowPlaying: {
    title?: string;
    artist?: string;
    collectionName?: string;
    playedBy?: string;
    queueCount?: number;
  } | null;
  topDonate: Array<{ userId: number; username: string; value: number }>;
  topLike: Array<{ userId: number; username: string; value: number }>;
  bridgeConnected: boolean;
}

const ROLE_ORDER: RoleLevel[] = [5, 4, 3, 2, 1];

const CONTROL_PREVIEWS = [
  {
    id: "broadcast",
    label: "Global Broadcast",
    minLevel: 2,
    latency: "1.2s",
    topic: "NSS_WebControl_v1",
    desc: "Kirim pengumuman berbadge Role atau Fake Donate visual ke seluruh server NSS secara instan dengan filter teks otomatis TextService.",
    command: 'POST /api/control/dispatch { commandType: "AnnounceGlobal" }',
  },
  {
    id: "moderation",
    label: "Live Moderation",
    minLevel: 2,
    latency: "1.4s",
    topic: "NSS_WebControl_v1",
    desc: "Warn, Jail, Freeze, Fly, Avatar Size, Kick, hingga Ban resmi lintas server lengkap dengan proteksi Anti-Abuse Immunity.",
    command: 'POST /api/control/dispatch { commandType: "ToggleJail", targetUserId }',
  },
  {
    id: "catalog",
    label: "Music & Dance Sync",
    minLevel: 2,
    latency: "1.6s",
    topic: "ClubAdmin_CustomMusic_v1",
    desc: "Tambah atau hapus Audio ID dan tarian R15/R6 permanen ke DataStore serta kontrol skip lagu Auto-DJ langsung dari browser.",
    command: 'POST /api/control/directory { action: "AddCustomMusic" }',
  },
  {
    id: "rbac",
    label: "Staff & 20 Titles",
    minLevel: 1,
    latency: "1.1s",
    topic: "ClubAdmin_Staff_v1",
    desc: "Kelola jabatan Guard–Founder, aktifkan VVIP otomatis, hanguskan leaderboard staff, dan berikan 20 Animasi Title permanen.",
    command: 'POST /api/control/directory { action: "SetStaffRole", level: 3 }',
  },
] as const;

export function BentoLanding({
  initialUser,
  initialTelemetry,
  allowLocalDevLogin = false,
}: {
  initialUser: StaffSessionUser | null;
  initialTelemetry: TelemetryState;
  allowLocalDevLogin?: boolean;
}) {
  const [telemetry, setTelemetry] = useState<TelemetryState>(initialTelemetry);
  const [selectedRole, setSelectedRole] = useState<RoleLevel>(5);
  const [lbTab, setLbTab] = useState<"donate" | "like">("donate");
  const [activePreview, setActivePreview] = useState<string>("broadcast");
  const [simFilterEnabled, setSimFilterEnabled] = useState(true);
  const [simImmunityEnabled, setSimImmunityEnabled] = useState(true);
  const [devLoading, setDevLoading] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const refreshTelemetry = async () => {
      try {
        const res = await fetch("/api/public/telemetry", { cache: "no-store" });
        if (res.ok && active) {
          const data = (await res.json()) as TelemetryState;
          setTelemetry(data);
        }
      } catch {
        // silent background retry
      }
    };

    const supabase = getSupabaseBrowser();
    const channel = supabase
      ? supabase
          .channel("nss-landing-live")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "live_servers" },
            () => {
              void refreshTelemetry();
            }
          )
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "leaderboard_snapshots" },
            () => {
              void refreshTelemetry();
            }
          )
          .subscribe()
      : null;

    const timer = setInterval(refreshTelemetry, 20_000);
    return () => {
      active = false;
      clearInterval(timer);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, []);

  const currentRoleMeta = ROLES[selectedRole];
  const currentPreview =
    CONTROL_PREVIEWS.find((c) => c.id === activePreview) || CONTROL_PREVIEWS[0];
  const lbEntries = lbTab === "donate" ? telemetry.topDonate : telemetry.topLike;

  const handleLocalDevPreview = async () => {
    setDevLoading(true);
    try {
      const res = await fetch("/api/auth/dev-preview", { method: "POST" });
      if (res.ok) {
        window.location.href = "/dashboard";
      }
    } finally {
      setDevLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden nss-grid-bg">
      {/* Subtle monochrome top ambience */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-[420px] opacity-60 dark:opacity-40"
        style={{
          background:
            "radial-gradient(60% 55% at 50% 0%, rgba(150,125,255,0.14) 0%, transparent 72%)",
        }}
      />

      {/* Floating Glass Navbar */}
      <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6">
        <div className="mx-auto flex max-w-[1260px] items-center justify-between rounded-2xl border border-[var(--nss-border)] bg-[var(--nss-surface)]/85 px-4 py-2.5 backdrop-blur-xl shadow-xs">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative h-10 w-10 shrink-0 rounded-full p-[1.5px] ring-1 ring-[var(--nss-border-strong)] transition-transform duration-200 group-hover:scale-105 bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/nss-emblem.jpg"
                alt="NSS Crest"
                className="h-full w-full rounded-full object-cover"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-[#44D298] ring-2 ring-[var(--nss-surface)]" />
            </div>
            <div className="hidden sm:block">
              <p className="font-display text-sm font-bold leading-none tracking-tight">
                Nightfall Silent Slaughter
              </p>
              <p className="mt-1 font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                FULLSTACK MAP CONTROL · UNIVERSE {NSS_EXPERIENCE.universeId}
              </p>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {[
              { label: "Live Pulse", href: "#live-pulse" },
              { label: "Role Gate", href: "#role-gate" },
              { label: "Web Control", href: "#web-control" },
              { label: "Komunitas", href: "#community" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-[var(--nss-text-muted)] transition-colors hover:bg-[var(--nss-inset)] hover:text-[var(--nss-text)]"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {initialUser ? (
              <Link
                href="/dashboard"
                className="inline-flex h-9 items-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] px-3.5 text-xs font-semibold text-[var(--nss-accent-btn-fg)] transition-opacity hover:opacity-90"
              >
                <span>Command Center</span>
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
      </header>

      {/* Main 12-Column Asymmetric Bento Grid */}
      <main className="relative z-10 mx-auto max-w-[1260px] px-4 pb-16 pt-6 sm:px-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* ============================================================== */}
          {/* BENTO 1: HERO COMMAND TILE (8 Cols)                            */}
          {/* ============================================================== */}
          <BentoCard className="lg:col-span-8 p-6 sm:p-8" delay={0.02}>
            <div className="flex h-full flex-col justify-between gap-7">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 py-1 text-[11px] font-medium">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#44D298] opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-[#44D298]" />
                    </span>
                    <span>Roblox Open Cloud + Supabase Realtime</span>
                  </span>
                  <span className="rounded-full border border-[var(--nss-border)] px-2.5 py-1 font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                    Place #{NSS_EXPERIENCE.placeId}
                  </span>
                </div>

                {/* Official NSS Crowned Banner Visual */}
                <div className="relative mt-5 overflow-hidden rounded-2xl border border-white/10 bg-[#05060a]">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 opacity-50"
                    style={{
                      background:
                        "radial-gradient(60% 70% at 50% 50%, rgba(92,160,255,0.28) 0%, transparent 72%)",
                    }}
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/nss-banner.jpg"
                    alt="Nightfall Silent Slaughter Official Banner"
                    className="relative z-10 mx-auto max-h-[190px] w-full object-contain px-4 py-3 sm:max-h-[215px]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#05060a] to-transparent" />
                </div>

                <h1 className="mt-5 font-display text-3xl font-extrabold leading-[1.06] tracking-[-0.035em] sm:text-4xl">
                  Kendalikan Malam.{" "}
                  <span className="text-[var(--nss-text-muted)]">
                    Kontrol Map Secara Langsung.
                  </span>
                </h1>

                <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--nss-text-muted)] sm:text-[15px]">
                  Pusat kendali fullstack resmi untuk{" "}
                  <strong className="font-semibold text-[var(--nss-text)]">
                    Nightfall Silent Slaughter
                  </strong>
                  . Pantau server aktif, moderasi pemain, kelola Staff &amp; 20
                  Animasi Title, siarkan pengumuman global, hingga atur katalog
                  musik &amp; dance secara real-time langsung dari browser Anda.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  {initialUser ? (
                    <Link
                      href="/dashboard"
                      className="inline-flex h-12 items-center gap-2.5 rounded-xl bg-[var(--nss-accent-btn-bg)] px-6 text-sm font-semibold text-[var(--nss-accent-btn-fg)] transition-all hover:opacity-90 active:scale-[0.98]"
                    >
                      <Terminal className="h-4 w-4" />
                      <span>Masuk Command Center (@{initialUser.username})</span>
                      <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <RobloxButton
                      size="lg"
                      label="Login with Roblox — Staff Portal"
                      onClick={() => setLoginModalOpen(true)}
                    />
                  )}

                  <a
                    href={NSS_EXPERIENCE.playUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-12 items-center gap-2 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-5 text-sm font-semibold transition-all hover:border-[var(--nss-text-muted)] active:scale-[0.98]"
                  >
                    <span>Mainkan Experience</span>
                    <ExternalLink className="h-3.5 w-3.5 opacity-70" />
                  </a>

                  {allowLocalDevLogin && !initialUser && (
                    <button
                      type="button"
                      onClick={handleLocalDevPreview}
                      disabled={devLoading}
                      className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-xl border border-[#967DFF]/40 bg-[#967DFF]/10 px-4 text-xs font-semibold text-[#967DFF] transition-colors hover:bg-[#967DFF]/20"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>{devLoading ? "Memuat..." : "Local Dev Preview (HAAZZZ14)"}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Architecture Trust Strip */}
              <div className="grid grid-cols-1 gap-2.5 border-t border-[var(--nss-border)] pt-5 sm:grid-cols-3">
                {[
                  {
                    icon: ShieldCheck,
                    title: "Validasi 5 Role Map",
                    sub: "OAuth 2.0 + ClubAdmin_Staff_v1",
                  },
                  {
                    icon: Zap,
                    title: "Sinkronisasi < 2 Detik",
                    sub: "Open Cloud MessagingService",
                  },
                  {
                    icon: Lock,
                    title: "Supabase RLS & Audit",
                    sub: "Tercatat permanen anti-bypass",
                  },
                ].map((feat) => (
                  <div
                    key={feat.title}
                    className="flex items-center gap-3 rounded-xl nss-inset px-3.5 py-2.5"
                  >
                    <feat.icon className="h-4 w-4 shrink-0 text-[var(--nss-text-muted)]" />
                    <div>
                      <p className="text-xs font-semibold leading-tight">
                        {feat.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--nss-text-muted)]">
                        {feat.sub}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </BentoCard>

          {/* ============================================================== */}
          {/* RIGHT STACK: LIVE PULSE + NOW PLAYING DJ (4 Cols)              */}
          {/* ============================================================== */}
          <div id="live-pulse" className="flex flex-col gap-4 lg:col-span-4">
            {/* BENTO 2: LIVE SERVER TELEMETRY */}
            <BentoCard className="p-5 flex-1" delay={0.07}>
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
                      telemetry.bridgeConnected ? "bg-[#44D298]" : "bg-[#EEC05C]"
                    }`}
                  />
                  {telemetry.bridgeConnected ? "BRIDGE ONLINE" : "STANDBY"}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl nss-inset p-4">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--nss-text-muted)]">
                    <Users className="h-3.5 w-3.5" />
                    <span>Pemain Online</span>
                  </div>
                  <p className="mt-2 font-mono-num text-3xl font-bold tracking-tight">
                    {telemetry.onlinePlayers}
                  </p>
                </div>

                <div className="rounded-2xl nss-inset p-4">
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--nss-text-muted)]">
                    <Server className="h-3.5 w-3.5" />
                    <span>Server Aktif</span>
                  </div>
                  <p className="mt-2 font-mono-num text-3xl font-bold tracking-tight">
                    {telemetry.activeServers}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between text-[11px] text-[var(--nss-text-muted)]">
                  <span>Kapasitas Live Club</span>
                  <span className="font-mono-num">
                    {telemetry.onlinePlayers} / {Math.max(1, telemetry.activeServers) * 50}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--nss-inset)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#967DFF] to-[#44D298] transition-all duration-500"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          6,
                          (telemetry.onlinePlayers /
                            (Math.max(1, telemetry.activeServers) * 50)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </BentoCard>

            {/* BENTO 3: NOW PLAYING CLUB AUTO-DJ */}
            <BentoCard className="p-5" delay={0.12}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Disc3 className="h-4 w-4 text-[#967DFF] animate-spin [animation-duration:7s]" />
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
                  {telemetry.nowPlaying?.title || "Nightfall Midnight Pulse"}
                </p>
                <p className="mt-0.5 truncate text-xs text-[var(--nss-text-muted)]">
                  {telemetry.nowPlaying?.artist || "NSS Server Auto-DJ"} ·{" "}
                  {telemetry.nowPlaying?.collectionName || "Electro Club & Dance"}
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-[var(--nss-border)] pt-2.5 text-[11px] text-[var(--nss-text-muted)]">
                  <span>DJ: {telemetry.nowPlaying?.playedBy || "Auto-DJ"}</span>
                  <span className="font-mono-num">
                    Queue: {telemetry.nowPlaying?.queueCount ?? 2}
                  </span>
                </div>
              </div>
            </BentoCard>
          </div>

          {/* ============================================================== */}
          {/* BENTO 4: INTERACTIVE 5-TIER STAFF ROLE GATE (5 Cols)           */}
          {/* ============================================================== */}
          <BentoCard id="role-gate" className="lg:col-span-5 p-6" delay={0.16}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-[#EEC05C]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                  Validasi Login Staff Map
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                RBAC 5 TIER
              </span>
            </div>

            <h2 className="mt-3 font-display text-xl font-bold tracking-tight">
              Hanya Akun Terdaftar yang Bisa Masuk
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--nss-text-muted)]">
              Setiap login Roblox diverifikasi langsung terhadap{" "}
              <code className="font-mono-num text-[var(--nss-text)]">
                ClubAdmin_Staff_v1
              </code>{" "}
              &amp; Developer Permanen. Pemain biasa otomatis ditolak.
            </p>

            {/* Role Selector Pills */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {ROLE_ORDER.map((lvl) => {
                const r = ROLES[lvl];
                const isSelected = selectedRole === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedRole(lvl)}
                    className="cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95"
                    style={{
                      borderColor: isSelected ? r.color : "var(--nss-border)",
                      backgroundColor: isSelected ? r.bgDark : "var(--nss-inset)",
                      color: isSelected ? r.color : "var(--nss-text-muted)",
                    }}
                  >
                    {r.name}
                  </button>
                );
              })}
            </div>

            {/* Active Role Inspector Panel */}
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedRole}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={IOS_SPRING}
                className="mt-4 rounded-2xl nss-inset p-4"
              >
                <div className="flex items-center justify-between">
                  <RoleBadge level={selectedRole} size="md" showLevel />
                  <span className="font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                    {currentRoleMeta.permanent ? "PERMANEN & KEBAL" : "DATASTORE SYNC"}
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[var(--nss-text-muted)]">
                  {currentRoleMeta.summary}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {[
                    "Auto VVIP",
                    "Web Portal",
                    selectedRole >= 2 ? "Global Broadcast" : "Warn & Lookup",
                    selectedRole >= 3 ? "Kick & Ban API" : "Anim Titles",
                    selectedRole >= 4 ? "Soft Shutdown" : "Anti-Abuse",
                  ].map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-md border border-[var(--nss-border)] bg-[var(--nss-surface)] px-2 py-0.5 text-[10px] font-medium"
                    >
                      <CheckCircle2 className="h-2.5 w-2.5 text-[#44D298]" />
                      {tag}
                    </span>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </BentoCard>

          {/* ============================================================== */}
          {/* BENTO 5: INTERACTIVE WEB CONTROL SHOWCASE (7 Cols)             */}
          {/* ============================================================== */}
          <BentoCard id="web-control" className="lg:col-span-7 p-6" delay={0.2}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Radio className="h-4 w-4 text-[#5CA0FF]" />
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                  Fullstack Real-Time Map Control
                </span>
              </div>
              <span className="rounded-full border border-[var(--nss-border)] bg-[var(--nss-inset)] px-2.5 py-0.5 font-mono-num text-[10px] text-[#44D298]">
                LATENCY {currentPreview.latency} · OPEN CLOUD
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CONTROL_PREVIEWS.map((item) => {
                const active = item.id === activePreview;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePreview(item.id)}
                    className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left transition-all ${
                      active
                        ? "border-[var(--nss-border-strong)] bg-[var(--nss-surface-elevated)] shadow-xs"
                        : "border-[var(--nss-border)] bg-[var(--nss-inset)] opacity-75 hover:opacity-100"
                    }`}
                  >
                    <p className="text-xs font-semibold leading-tight">
                      {item.label}
                    </p>
                    <p className="mt-1 font-mono-num text-[10px] text-[var(--nss-text-muted)]">
                      Min. Level {item.minLevel}
                    </p>
                  </button>
                );
              })}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentPreview.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={IOS_SPRING}
                className="mt-4 rounded-2xl nss-inset p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-num text-[11px] text-[#5CA0FF]">
                    {currentPreview.topic}
                  </span>
                  <RoleBadge level={currentPreview.minLevel} size="xs" />
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[var(--nss-text-muted)]">
                  {currentPreview.desc}
                </p>
                <div className="mt-3 overflow-x-auto rounded-xl border border-[var(--nss-border)] bg-[var(--nss-surface)] px-3 py-2 font-mono-num text-[11px]">
                  <span className="text-[#44D298]">$</span> {currentPreview.command}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* NSS Signature Rounded-Square Switches Preview */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl nss-inset px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-semibold">TextService Compliance</p>
                  <p className="text-[11px] text-[var(--nss-text-muted)]">
                    Filter otomatis RBX-CHT-001
                  </p>
                </div>
                <NssSwitch
                  checked={simFilterEnabled}
                  onChange={setSimFilterEnabled}
                  label="TextService compliance"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl nss-inset px-3.5 py-2.5">
                <div>
                  <p className="text-xs font-semibold">Hierarchy Immunity</p>
                  <p className="text-[11px] text-[var(--nss-text-muted)]">
                    Proteksi Staff setara/lebih tinggi
                  </p>
                </div>
                <NssSwitch
                  checked={simImmunityEnabled}
                  onChange={setSimImmunityEnabled}
                  label="Hierarchy immunity"
                />
              </div>
            </div>
          </BentoCard>

          {/* ============================================================== */}
          {/* BENTO 6: LIVE GLOBAL LEADERBOARD PREVIEW (5 Cols)              */}
          {/* ============================================================== */}
          <BentoCard className="lg:col-span-5 p-6" delay={0.24}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {lbTab === "donate" ? (
                  <Crown className="h-4 w-4 text-[#EEC05C]" />
                ) : (
                  <Heart className="h-4 w-4 text-[#FF6EC7]" />
                )}
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                  Global Leaderboard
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
                    Peringkat non-staff akan tampil otomatis begitu server map
                    NSS online &amp; terhubung ke Bridge.
                  </p>
                </div>
              )}
            </div>

            <p className="mt-3 text-[11px] text-[var(--nss-text-muted)]">
              Sesuai aturan NSS: seluruh akun Staff (Developer–Guard) otomatis
              dikecualikan dari Top Donate &amp; Top Like.
            </p>
          </BentoCard>

          {/* ============================================================== */}
          {/* BENTO 7: EXPERIENCE & COMMUNITY CTA CARD (7 Cols)              */}
          {/* ============================================================== */}
          <BentoCard id="community" className="lg:col-span-7 p-6" delay={0.28}>
            <div className="flex h-full flex-col justify-between gap-6">
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-[var(--nss-border-strong)] bg-black p-0.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/images/nss-emblem.jpg"
                        alt="NSS Community Crest"
                        className="h-full w-full rounded-full object-cover"
                      />
                    </div>
                    <div>
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--nss-text-muted)]">
                        Komunitas Resmi &amp; Ekosistem NSS
                      </span>
                      <p className="font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                        Group #{NSS_EXPERIENCE.groupId}
                      </p>
                    </div>
                  </div>
                </div>

                <h2 className="mt-3 font-display text-2xl font-bold tracking-tight">
                  Satu Ekosistem — Dari In-Game Club ke Web Control
                </h2>

                <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {[
                    {
                      k: "20 Animasi",
                      v: "Custom Title",
                      desc: "Grant / Revoke satuan atau massal permanen.",
                    },
                    {
                      k: "VIP & VVIP",
                      v: "Sync Otomatis",
                      desc: "VIP gratis member grup & VVIP otomatis Staff.",
                    },
                    {
                      k: "Saweria",
                      v: "Webhook Vercel",
                      desc: "Relay donasi & riwayat tersimpan di Supabase.",
                    },
                  ].map((box) => (
                    <div key={box.k} className="rounded-2xl nss-inset p-3.5">
                      <p className="font-mono-num text-xs font-bold text-[#EEC05C]">
                        {box.k}
                      </p>
                      <p className="mt-0.5 text-sm font-bold">{box.v}</p>
                      <p className="mt-1 text-[11px] leading-snug text-[var(--nss-text-muted)]">
                        {box.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--nss-border)] pt-4">
                <a
                  href={NSS_EXPERIENCE.groupUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--nss-text-muted)] transition-colors hover:text-[var(--nss-text)]"
                >
                  <span>Gabung Komunitas Nightfall Silent Slaughter</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>

                {initialUser ? (
                  <Link
                    href="/dashboard"
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] px-4 text-xs font-semibold text-[var(--nss-accent-btn-fg)]"
                  >
                    <span>Buka Dashboard</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                ) : (
                  <RobloxButton
                    size="sm"
                    label="Masuk Portal Staff"
                    onClick={() => setLoginModalOpen(true)}
                  />
                )}
              </div>
            </div>
          </BentoCard>
        </div>

        {/* Footer */}
        <footer className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-[var(--nss-border)] pt-6 text-xs text-[var(--nss-text-muted)] sm:flex-row">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/nss-emblem.jpg"
              alt="NSS"
              className="h-6 w-6 rounded-full border border-[var(--nss-border)] object-cover"
            />
            <p>
              © {new Date().getFullYear()} Nightfall Silent Slaughter (NSS). Built
              for Vercel &amp; Supabase.
            </p>
          </div>
          <div className="flex items-center gap-4 font-mono-num text-[11px]">
            <Link href="/privacy" className="transition-colors hover:text-[var(--nss-text)]">
              PRIVASI
            </Link>
            <span>·</span>
            <Link href="/terms" className="transition-colors hover:text-[var(--nss-text)]">
              KETENTUAN
            </Link>
            <span>·</span>
            <span>ROBLOX OAUTH 2.0</span>
          </div>
        </footer>
      </main>

      <StaffLoginModal
        open={loginModalOpen}
        onClose={() => setLoginModalOpen(false)}
      />
    </div>
  );
}
