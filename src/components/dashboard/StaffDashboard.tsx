"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  Crown,
  Disc3,
  FileClock,
  Flame,
  Gavel,
  LayoutGrid,
  Lock,
  LogOut,
  Megaphone,
  Music,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Server,
  Shield,
  SkipForward,
  Snowflake,
  Sparkles,
  Trash2,
  UserCheck,
  UserX,
  Users,
  Wind,
  XCircle,
} from "lucide-react";
import { BentoCard, IOS_SPRING } from "@/components/ui/BentoCard";
import { NssSwitch } from "@/components/ui/NssSwitch";
import { RoleBadge, VipBadge } from "@/components/ui/RoleBadge";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import {
  ANIM_TITLES,
  MUSIC_COLLECTIONS,
  PERMISSIONS,
  ROLES,
  type RoleLevel,
} from "@/lib/nss-config";
import type { StaffSessionUser } from "@/lib/session";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

interface LiveServer {
  job_id: string;
  place_id: number;
  player_count: number;
  max_players: number;
  now_playing_music: {
    title?: string;
    artist?: string;
    playedBy?: string;
    collectionName?: string;
    queueCount?: number;
  };
  uptime_seconds: number;
  last_heartbeat_at: string;
}

interface LivePlayer {
  id: string;
  job_id: string;
  roblox_user_id: number;
  username: string;
  display_name: string;
  role_level: number;
  role_name: string;
  vip_tier: string;
  warn_count: number;
  is_jailed: boolean;
  is_frozen: boolean;
  is_flying: boolean;
  size_scale: number;
}

interface StaffMember {
  roblox_user_id: number;
  username: string;
  display_name: string;
  avatar_url: string | null;
  role_level: number;
  role_name: string;
  vip_tier: string;
  is_permanent: boolean;
}

interface CommandRecord {
  id: string;
  actor_username: string;
  actor_role_level: number;
  command_type: string;
  target_label: string | null;
  status: "pending" | "dispatched" | "executed" | "failed";
  result_message: string | null;
  created_at: string;
}

interface AuditRecord {
  id: string;
  actor_username: string;
  actor_role_level: number;
  actor_role_name: string;
  action: string;
  target_label: string | null;
  success: boolean;
  created_at: string;
}

interface SaweriaRecord {
  id: string;
  donator_name: string;
  amount_raw: number;
  message: string;
  forwarded_to_roblox: boolean;
  created_at: string;
}

interface CustomMusicItem {
  id: string;
  title: string;
  artist: string;
  soundId: string;
  collectionName: string;
  addedBy?: string;
}

interface CustomDanceItem {
  id: string;
  name: string;
  category: string;
  r15: string;
  r6: string;
  looped: boolean;
  addedBy?: string;
}

interface OverviewData {
  me: StaffSessionUser;
  systemStatus: {
    supabase: { hasUrl: boolean; hasServiceKey: boolean; hasPublishableKey: boolean };
    openCloudReady: boolean;
    oauthReady: boolean;
    activeServersCount: number;
    onlinePlayersCount: number;
  };
  servers: LiveServer[];
  livePlayers: LivePlayer[];
  staffList: StaffMember[];
  commands: CommandRecord[];
  auditLogs: AuditRecord[];
  saweriaDonations: SaweriaRecord[];
  customMusic: CustomMusicItem[];
  customDances: CustomDanceItem[];
}

interface LookupResult {
  found: boolean;
  userId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  roleLevel: number;
  roleName: string;
  isPermanent: boolean;
  vipTier: string;
  ownedAnimTitles: string[];
  openCloudSynced: boolean;
}

type NavTab = "overview" | "servers" | "directory" | "broadcast" | "catalog" | "audit";

export function StaffDashboard({ initialUser }: { initialUser: StaffSessionUser }) {
  const [tab, setTab] = useState<NavTab>("overview");
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  // Server & Player Moderation State
  const [selectedJobId, setSelectedJobId] = useState<string>("ALL");
  const [playerFilter, setPlayerFilter] = useState("");
  const [modReason, setModReason] = useState("Mohon patuhi peraturan Nightfall Silent Slaughter.");
  const [sizeInput, setSizeInput] = useState("1.0");
  const [banDurationHours, setBanDurationHours] = useState("0");
  const [banExcludeAlts, setBanExcludeAlts] = useState(false);

  // Lookup & Staff / VIP / Anim Title State
  const [lookupQuery, setLookupQuery] = useState("");
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupTarget, setLookupTarget] = useState<LookupResult | null>(null);
  const [selectedAnims, setSelectedAnims] = useState<string[]>([]);

  // Broadcast, Fake Donate & DJ State
  const [announceText, setAnnounceText] = useState("");
  const [announceTargetJobId, setAnnounceTargetJobId] = useState<string>("ALL");
  const [fakeSource, setFakeSource] = useState<"robux" | "saweria">("robux");
  const [fakeName, setFakeName] = useState("");
  const [fakeAmount, setFakeAmount] = useState("1000");
  const [fakeMsg, setFakeMsg] = useState("Semangat terus Nightfall Silent Slaughter!");
  const [djAudioId, setDjAudioId] = useState("");
  const [djTitle, setDjTitle] = useState("");
  const [shutdownReason, setShutdownReason] = useState("Update map NSS — silakan join kembali dalam beberapa detik.");

  // Catalog State
  const [musicTitle, setMusicTitle] = useState("");
  const [musicArtist, setMusicArtist] = useState("");
  const [musicAudioId, setMusicAudioId] = useState("");
  const [musicColId, setMusicColId] = useState<string>(MUSIC_COLLECTIONS[0].id);
  const [danceName, setDanceName] = useState("");
  const [danceCategory, setDanceCategory] = useState<"Dance" | "Emote">("Dance");
  const [danceR15, setDanceR15] = useState("");
  const [danceR6, setDanceR6] = useState("");
  const [danceLooped, setDanceLooped] = useState(true);

  const [busyAction, setBusyAction] = useState<string | null>(null);

  const showToast = useCallback((kind: "success" | "error", text: string) => {
    setToast({ kind, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const fetchOverview = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard/overview", { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/";
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as OverviewData;
        setData(json);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchOverview(true);

    const supabase = getSupabaseBrowser();
    const channel = supabase
      ? supabase
          .channel("nss-dashboard-realtime")
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "live_servers" },
            () => {
              void fetchOverview(true);
            }
          )
          .subscribe()
      : null;

    const timer = setInterval(() => {
      void fetchOverview(true);
    }, 8000);

    return () => {
      clearInterval(timer);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [fetchOverview]);

  const me = data?.me || initialUser;

  const dispatchCommand = async (
    key: string,
    body: {
      commandType: string;
      targetJobId?: string | null;
      targetUserId?: number | null;
      targetLabel?: string | null;
      payload?: Record<string, unknown>;
    }
  ) => {
    setBusyAction(key);
    try {
      const res = await fetch("/api/control/dispatch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !json.ok) {
        showToast("error", json.error || "Perintah gagal dieksekusi.");
      } else {
        showToast("success", json.message || "Perintah berhasil dikirim!");
        void fetchOverview(true);
      }
    } catch {
      showToast("error", "Gagal menghubungi API server.");
    } finally {
      setBusyAction(null);
    }
  };

  const runDirectoryAction = async (key: string, body: Record<string, unknown>) => {
    setBusyAction(key);
    try {
      const res = await fetch("/api/control/directory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !json.ok) {
        showToast("error", json.error || "Gagal menyimpan perubahan.");
      } else {
        showToast("success", json.message || "Perubahan berhasil disinkronkan!");
        void fetchOverview(true);
        if (lookupTarget) {
          void handleLookup(String(lookupTarget.userId));
        }
      }
    } catch {
      showToast("error", "Kesalahan jaringan saat sinkronisasi.");
    } finally {
      setBusyAction(null);
    }
  };

  const handleLookup = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? lookupQuery).trim();
    if (!q) return;
    setLookupLoading(true);
    try {
      const res = await fetch(`/api/control/player-lookup?q=${encodeURIComponent(q)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as LookupResult & { message?: string; error?: string };
      if (!res.ok || !json.found) {
        setLookupTarget(null);
        showToast("error", json.message || json.error || "Pengguna tidak ditemukan.");
      } else {
        setLookupTarget(json);
      }
    } catch {
      showToast("error", "Gagal mencari pengguna Roblox.");
    } finally {
      setLookupLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  };

  const navItems: Array<{ id: NavTab; label: string; icon: React.ElementType; minLevel: number }> = [
    { id: "overview", label: "Overview", icon: LayoutGrid, minLevel: 1 },
    { id: "servers", label: "Live & Moderasi", icon: Server, minLevel: 1 },
    { id: "directory", label: "Staff, VIP & Title", icon: Shield, minLevel: 1 },
    { id: "broadcast", label: "Broadcast & DJ", icon: Megaphone, minLevel: 2 },
    { id: "catalog", label: "Katalog Musik/Dance", icon: Music, minLevel: 2 },
    { id: "audit", label: "Audit & Saweria", icon: FileClock, minLevel: 1 },
  ];

  const visibleNav = navItems.filter((n) => me.roleLevel >= n.minLevel);

  const filteredPlayers = (data?.livePlayers || []).filter((p) => {
    if (selectedJobId !== "ALL" && p.job_id !== selectedJobId) return false;
    if (!playerFilter.trim()) return true;
    const q = playerFilter.toLowerCase();
    return (
      p.username.toLowerCase().includes(q) ||
      p.display_name.toLowerCase().includes(q) ||
      String(p.roblox_user_id).includes(q)
    );
  });

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return iso;
    }
  };

  return (
    <div className="min-h-screen nss-grid-bg pb-16">
      {/* Floating Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={IOS_SPRING}
            className="fixed right-5 top-5 z-50 flex max-w-md items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-xl backdrop-blur-xl"
            style={{
              backgroundColor: "var(--nss-surface)",
              borderColor: toast.kind === "success" ? "#44D29860" : "#FF453A60",
            }}
          >
            {toast.kind === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#44D298]" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-[#FF453A]" />
            )}
            <span>{toast.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Staff Command Header */}
      <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--nss-border)] bg-[var(--nss-surface)]/88 px-4 py-2.5 backdrop-blur-xl shadow-xs">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--nss-border)] bg-[var(--nss-inset)] text-[var(--nss-text-muted)] transition-colors hover:text-[var(--nss-text)]"
              title="Kembali ke Landing Page"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[var(--nss-border-strong)] bg-black">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/nss-emblem.jpg"
                alt="NSS Emblem"
                className="h-full w-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-bold tracking-tight">
                  NSS Command Center
                </span>
                <RoleBadge level={me.roleLevel} size="xs" showLevel />
              </div>
              <p className="font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                @{me.username} · ID {me.userId}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchOverview(false)}
              disabled={refreshing}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--nss-border)] bg-[var(--nss-inset)] px-3 text-xs font-medium transition-colors hover:border-[var(--nss-border-strong)]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Sync</span>
            </button>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-[#FF453A]/30 bg-[#FF453A]/10 px-3 text-xs font-semibold text-[#FF453A] transition-colors hover:bg-[#FF453A]/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1320px] px-4 pt-5 sm:px-6">
        {/* Bento Module Navigation Bar */}
        <nav className="mb-5 flex items-center gap-1.5 overflow-x-auto pb-1">
          {visibleNav.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? "border-[var(--nss-border-strong)] bg-[var(--nss-accent-btn-bg)] text-[var(--nss-accent-btn-fg)] shadow-xs"
                    : "border-[var(--nss-border)] bg-[var(--nss-surface)] text-[var(--nss-text-muted)] hover:text-[var(--nss-text)]"
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* ================================================================ */}
        {/* TAB 1: OVERVIEW BENTO                                            */}
        {/* ================================================================ */}
        {tab === "overview" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* 4 KPI Bento Cards */}
            <BentoCard className="lg:col-span-3 p-5" delay={0.02}>
              <div className="flex items-center justify-between text-xs text-[var(--nss-text-muted)]">
                <span>Pemain Online</span>
                <Users className="h-4 w-4 text-[#44D298]" />
              </div>
              <p className="mt-3 font-mono-num text-3xl font-bold">
                {loading ? "—" : data?.systemStatus.onlinePlayersCount ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">
                Lintas seluruh server NSS aktif
              </p>
            </BentoCard>

            <BentoCard className="lg:col-span-3 p-5" delay={0.05}>
              <div className="flex items-center justify-between text-xs text-[var(--nss-text-muted)]">
                <span>Server Aktif</span>
                <Server className="h-4 w-4 text-[#5CA0FF]" />
              </div>
              <p className="mt-3 font-mono-num text-3xl font-bold">
                {loading ? "—" : data?.systemStatus.activeServersCount ?? 0}
              </p>
              <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">
                Heartbeat real-time 15 detik
              </p>
            </BentoCard>

            <BentoCard className="lg:col-span-3 p-5" delay={0.08}>
              <div className="flex items-center justify-between text-xs text-[var(--nss-text-muted)]">
                <span>Staff Terdaftar</span>
                <Shield className="h-4 w-4 text-[#EEC05C]" />
              </div>
              <p className="mt-3 font-mono-num text-3xl font-bold">
                {loading ? "—" : data?.staffList.length ?? 1}
              </p>
              <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">
                Developer · Founder · Mod · Admin · Guard
              </p>
            </BentoCard>

            <BentoCard className="lg:col-span-3 p-5" delay={0.11}>
              <div className="flex items-center justify-between text-xs text-[var(--nss-text-muted)]">
                <span>Koneksi Open Cloud</span>
                <Activity className="h-4 w-4 text-[#967DFF]" />
              </div>
              <p className="mt-3 font-display text-lg font-bold">
                {data?.systemStatus.openCloudReady ? "Terhubung" : "Perlu API Key"}
              </p>
              <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">
                {data?.systemStatus.openCloudReady
                  ? "DataStore & MessagingService Siap"
                  : "Isi ROBLOX_OPEN_CLOUD_API_KEY di Vercel"}
              </p>
            </BentoCard>

            {/* Quick Global Broadcast (7 cols) */}
            <BentoCard className="lg:col-span-7 p-6" delay={0.14}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-[#967DFF]" />
                  <h2 className="font-display text-base font-bold">
                    Quick Global Announcement
                  </h2>
                </div>
                <RoleBadge level={PERMISSIONS.Broadcast} size="xs" />
              </div>
              <p className="mt-1 text-xs text-[var(--nss-text-muted)]">
                Tampilan 100% identik dengan banner In-Game (DisplayName asli + Animasi Title + filter TextService otomatis).
              </p>
              <div className="mt-4 flex flex-col gap-2.5">
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <select
                    value={announceTargetJobId}
                    onChange={(e) => setAnnounceTargetJobId(e.target.value)}
                    disabled={me.roleLevel < PERMISSIONS.Broadcast}
                    aria-label="Pilih Cakupan Server Pengumuman"
                    className="h-11 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs font-medium outline-none sm:w-52"
                  >
                    <option value="ALL">Semua Server (Global)</option>
                    {(data?.servers || []).map((srv, idx) => (
                      <option key={srv.job_id} value={srv.job_id}>
                        Server #{idx + 1} ({srv.player_count}/{srv.max_players})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    maxLength={140}
                    value={announceText}
                    onChange={(e) => setAnnounceText(e.target.value)}
                    disabled={me.roleLevel < PERMISSIONS.Broadcast}
                    placeholder={
                      me.roleLevel < PERMISSIONS.Broadcast
                        ? "Hanya Admin (L2) ke atas yang dapat mengirim Pengumuman"
                        : "Tulis isi pengumuman untuk pemain..."
                    }
                    className="h-11 flex-1 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3.5 text-xs outline-none focus:border-[#967DFF]"
                  />
                  <button
                    type="button"
                    disabled={
                      me.roleLevel < PERMISSIONS.Broadcast ||
                      announceText.trim().length < 2 ||
                      busyAction === "quick-announce"
                    }
                    onClick={() =>
                      void dispatchCommand("quick-announce", {
                        commandType: "AnnounceGlobal",
                        targetJobId: announceTargetJobId === "ALL" ? null : announceTargetJobId,
                        targetLabel:
                          announceTargetJobId === "ALL"
                            ? "Semua Server (Global)"
                            : `Server ${announceTargetJobId.slice(0, 8)}...`,
                        payload: { message: announceText.trim() },
                      }).then(() => setAnnounceText(""))
                    }
                    className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] px-5 text-xs font-semibold text-[var(--nss-accent-btn-fg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{announceTargetJobId === "ALL" ? "Siarkan Global" : "Kirim ke Server"}</span>
                  </button>
                </div>
              </div>

              {/* System Health Checklist */}
              <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  {
                    label: "Supabase DB & RLS",
                    ok: Boolean(data?.systemStatus.supabase.hasServiceKey),
                  },
                  {
                    label: "Roblox OAuth 2.0",
                    ok: Boolean(data?.systemStatus.oauthReady),
                  },
                  {
                    label: "Roblox Open Cloud",
                    ok: Boolean(data?.systemStatus.openCloudReady),
                  },
                ].map((chk) => (
                  <div
                    key={chk.label}
                    className="flex items-center justify-between rounded-xl nss-inset px-3 py-2 text-[11px]"
                  >
                    <span className="font-medium">{chk.label}</span>
                    <span
                      className={`font-mono-num font-semibold ${
                        chk.ok ? "text-[#44D298]" : "text-[#EEC05C]"
                      }`}
                    >
                      {chk.ok ? "READY" : "ENV NEEDED"}
                    </span>
                  </div>
                ))}
              </div>
            </BentoCard>

            {/* Live Command Queue Feed (5 cols) */}
            <BentoCard className="lg:col-span-5 p-6" delay={0.18}>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold">
                  Antrian &amp; Status Perintah Live
                </h2>
                <button
                  type="button"
                  disabled={me.roleLevel < 2 || busyAction === "reload-dir"}
                  onClick={() =>
                    void dispatchCommand("reload-dir", {
                      commandType: "ReloadDirectory",
                      targetLabel: "All Servers",
                      payload: {},
                    })
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--nss-border)] bg-[var(--nss-inset)] px-2.5 py-1 text-[11px] font-medium hover:border-[var(--nss-border-strong)] disabled:opacity-45"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Force Sync Map</span>
                </button>
              </div>

              <div className="mt-4 max-h-[260px] space-y-2 overflow-y-auto pr-1">
                {(data?.commands || []).length === 0 ? (
                  <div className="rounded-2xl nss-inset p-5 text-center text-xs text-[var(--nss-text-muted)]">
                    Belum ada perintah dikirim dari website.
                  </div>
                ) : (
                  (data?.commands || []).slice(0, 10).map((cmd) => (
                    <div
                      key={cmd.id}
                      className="rounded-xl nss-inset px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-num font-semibold">
                          {cmd.command_type}
                        </span>
                        <span
                          className="rounded-md px-2 py-0.5 font-mono-num text-[10px] font-semibold uppercase"
                          style={{
                            backgroundColor:
                              cmd.status === "executed"
                                ? "rgba(68,210,152,0.16)"
                                : cmd.status === "failed"
                                ? "rgba(255,69,58,0.16)"
                                : "rgba(238,192,92,0.16)",
                            color:
                              cmd.status === "executed"
                                ? "#44D298"
                                : cmd.status === "failed"
                                ? "#FF453A"
                                : "#EEC05C",
                          }}
                        >
                          {cmd.status}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">
                        @{cmd.actor_username} → {cmd.target_label || "All Servers"} ·{" "}
                        {formatTime(cmd.created_at)}
                      </p>
                      {cmd.result_message && (
                        <p className="mt-1 text-[11px] opacity-80">{cmd.result_message}</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </BentoCard>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: LIVE SERVERS & PLAYER MODERATION                          */}
        {/* ================================================================ */}
        {tab === "servers" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Active Servers Sidebar (4 cols) */}
            <BentoCard className="lg:col-span-4 p-5" delay={0.02}>
              <h2 className="font-display text-base font-bold">Server Aktif</h2>
              <p className="mt-0.5 text-xs text-[var(--nss-text-muted)]">
                Pilih server untuk memfilter pemain online.
              </p>

              <div className="mt-4 space-y-2">
                <button
                  type="button"
                  onClick={() => setSelectedJobId("ALL")}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition-all ${
                    selectedJobId === "ALL"
                      ? "border-[var(--nss-border-strong)] bg-[var(--nss-surface-elevated)]"
                      : "border-[var(--nss-border)] bg-[var(--nss-inset)] opacity-75"
                  }`}
                >
                  <span>Semua Server</span>
                  <span className="font-mono-num">
                    {data?.livePlayers.length ?? 0} pemain
                  </span>
                </button>

                {(data?.servers || []).map((srv, idx) => (
                  <button
                    key={srv.job_id}
                    type="button"
                    onClick={() => setSelectedJobId(srv.job_id)}
                    className={`w-full cursor-pointer rounded-xl border px-3.5 py-3 text-left transition-all ${
                      selectedJobId === srv.job_id
                        ? "border-[#967DFF] bg-[var(--nss-surface-elevated)]"
                        : "border-[var(--nss-border)] bg-[var(--nss-inset)] opacity-85 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold">Server #{idx + 1}</span>
                      <span className="font-mono-num text-[11px] text-[#44D298]">
                        {srv.player_count}/{srv.max_players}
                      </span>
                    </div>
                    <p className="mt-1 truncate font-mono-num text-[10px] text-[var(--nss-text-muted)]">
                      {srv.job_id}
                    </p>
                    {srv.now_playing_music?.title && (
                      <p className="mt-1.5 truncate text-[11px] text-[var(--nss-text-muted)]">
                        ♫ {srv.now_playing_music.title}
                      </p>
                    )}
                  </button>
                ))}

                {(data?.servers || []).length === 0 && (
                  <div className="rounded-xl nss-inset p-4 text-xs text-[var(--nss-text-muted)]">
                    Belum ada server online yang mengirim heartbeat. Pastikan{" "}
                    <code className="font-mono-num text-[var(--nss-text)]">
                      ClubWebBridgeConfig.WEB_URL
                    </code>{" "}
                    sudah terisi &amp; HttpService aktif di Roblox Studio.
                  </div>
                )}
              </div>

              {/* Moderation Default Reason & Size Settings */}
              <div className="mt-5 space-y-3 border-t border-[var(--nss-border)] pt-4">
                <div>
                  <label className="text-[11px] font-semibold text-[var(--nss-text-muted)]">
                    Alasan Warn / Kick / Ban
                  </label>
                  <input
                    type="text"
                    value={modReason}
                    onChange={(e) => setModReason(e.target.value)}
                    className="mt-1 h-9 w-full rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-[var(--nss-text-muted)]">
                      Skala Size (0.5–10)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="10"
                      value={sizeInput}
                      onChange={(e) => setSizeInput(e.target.value)}
                      className="mt-1 h-9 w-full rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 font-mono-num text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-[var(--nss-text-muted)]">
                      Durasi Ban (Jam, 0=Perm)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={banDurationHours}
                      onChange={(e) => setBanDurationHours(e.target.value)}
                      className="mt-1 h-9 w-full rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 font-mono-num text-xs outline-none"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-xl nss-inset px-3 py-2">
                  <span className="text-[11px] font-medium">Kecualikan Alt Accounts saat Ban</span>
                  <NssSwitch checked={banExcludeAlts} onChange={setBanExcludeAlts} />
                </div>
              </div>
            </BentoCard>

            {/* Live Players Moderation List (8 cols) */}
            <BentoCard className="lg:col-span-8 p-5" delay={0.06}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold">
                    Pemain Online ({filteredPlayers.length})
                  </h2>
                  <p className="text-xs text-[var(--nss-text-muted)]">
                    Tindakan langsung terkirim ke server target (&lt; 2 detik) dengan proteksi hierarki anti-abuse.
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--nss-text-muted)]" />
                  <input
                    type="text"
                    value={playerFilter}
                    onChange={(e) => setPlayerFilter(e.target.value)}
                    placeholder="Cari username / UserId..."
                    className="h-9 w-full rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] pl-8 pr-3 text-xs outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 space-y-2.5">
                {filteredPlayers.length === 0 ? (
                  <div className="rounded-2xl nss-inset p-8 text-center text-xs text-[var(--nss-text-muted)]">
                    Tidak ada pemain online yang cocok saat ini.
                  </div>
                ) : (
                  filteredPlayers.map((p) => {
                    const immune =
                      p.roblox_user_id !== me.userId &&
                      (p.role_level >= me.roleLevel || p.role_level === 5);

                    return (
                      <div
                        key={p.id}
                        className="rounded-2xl nss-inset p-4 transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold">{p.display_name}</span>
                              <span className="font-mono-num text-xs text-[var(--nss-text-muted)]">
                                @{p.username} · #{p.roblox_user_id}
                              </span>
                              <RoleBadge level={p.role_level} size="xs" />
                              <VipBadge tier={p.vip_tier} />
                            </div>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono-num text-[10px] text-[var(--nss-text-muted)]">
                              <span>Warn: {p.warn_count}</span>
                              <span>·</span>
                              <span>Size: {Number(p.size_scale).toFixed(1)}x</span>
                              {p.is_jailed && (
                                <span className="text-[#F2925C] font-semibold">JAILED</span>
                              )}
                              {p.is_frozen && (
                                <span className="text-[#5CA0FF] font-semibold">FROZEN</span>
                              )}
                              {p.is_flying && (
                                <span className="text-[#967DFF] font-semibold">FLYING</span>
                              )}
                            </div>
                          </div>

                          {immune && (
                            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--nss-border)] px-2.5 py-1 text-[10px] font-semibold text-[var(--nss-text-muted)]">
                              <Lock className="h-3 w-3" /> Kebal Hierarki
                            </span>
                          )}
                        </div>

                        {!immune && (
                          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--nss-border)] pt-3">
                            <button
                              type="button"
                              onClick={() =>
                                void dispatchCommand(`warn-${p.roblox_user_id}`, {
                                  commandType: "WarnPlayer",
                                  targetJobId: p.job_id,
                                  targetUserId: p.roblox_user_id,
                                  targetLabel: `@${p.username}`,
                                  payload: { reason: modReason },
                                })
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] px-2.5 py-1 text-[11px] font-medium hover:border-[#EEC05C]"
                            >
                              <AlertTriangle className="h-3 w-3 text-[#EEC05C]" /> Warn
                            </button>

                            {me.roleLevel >= 2 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void dispatchCommand(`jail-${p.roblox_user_id}`, {
                                      commandType: "ToggleJail",
                                      targetJobId: p.job_id,
                                      targetUserId: p.roblox_user_id,
                                      targetLabel: `@${p.username}`,
                                    })
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] px-2.5 py-1 text-[11px] font-medium"
                                >
                                  <Gavel className="h-3 w-3 text-[#F2925C]" />{" "}
                                  {p.is_jailed ? "Unjail" : "Jail"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void dispatchCommand(`freeze-${p.roblox_user_id}`, {
                                      commandType: "ToggleFreeze",
                                      targetJobId: p.job_id,
                                      targetUserId: p.roblox_user_id,
                                      targetLabel: `@${p.username}`,
                                    })
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] px-2.5 py-1 text-[11px] font-medium"
                                >
                                  <Snowflake className="h-3 w-3 text-[#5CA0FF]" />{" "}
                                  {p.is_frozen ? "Unfreeze" : "Freeze"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void dispatchCommand(`fly-${p.roblox_user_id}`, {
                                      commandType: "ToggleFly",
                                      targetJobId: p.job_id,
                                      targetUserId: p.roblox_user_id,
                                      targetLabel: `@${p.username}`,
                                      payload: { speed: 35 },
                                    })
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] px-2.5 py-1 text-[11px] font-medium"
                                >
                                  <Wind className="h-3 w-3 text-[#967DFF]" /> Fly
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void dispatchCommand(`size-${p.roblox_user_id}`, {
                                      commandType: "SetSize",
                                      targetJobId: p.job_id,
                                      targetUserId: p.roblox_user_id,
                                      targetLabel: `@${p.username}`,
                                      payload: { scale: Number(sizeInput) || 1 },
                                    })
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] px-2.5 py-1 text-[11px] font-medium"
                                >
                                  <Sparkles className="h-3 w-3" /> Size {sizeInput}x
                                </button>
                              </>
                            )}

                            {me.roleLevel >= 3 && p.roblox_user_id !== me.userId && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void dispatchCommand(`kick-${p.roblox_user_id}`, {
                                      commandType: "KickPlayer",
                                      targetJobId: p.job_id,
                                      targetUserId: p.roblox_user_id,
                                      targetLabel: `@${p.username}`,
                                      payload: { reason: modReason },
                                    })
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#FF453A]/35 bg-[#FF453A]/10 px-2.5 py-1 text-[11px] font-semibold text-[#FF453A]"
                                >
                                  <UserX className="h-3 w-3" /> Kick
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (
                                      window.confirm(
                                        `Yakin ingin BAN resmi @${p.username} (${p.roblox_user_id})?`
                                      )
                                    ) {
                                      void dispatchCommand(`ban-${p.roblox_user_id}`, {
                                        commandType: "BanPlayer",
                                        targetUserId: p.roblox_user_id,
                                        targetLabel: `@${p.username}`,
                                        payload: {
                                          reason: modReason,
                                          durationHours: Number(banDurationHours) || 0,
                                          excludeAltAccounts: banExcludeAlts,
                                        },
                                      });
                                    }
                                  }}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#FF453A]/45 bg-[#FF453A]/18 px-2.5 py-1 text-[11px] font-semibold text-[#FF453A]"
                                >
                                  <Ban className="h-3 w-3" /> Ban Resmi
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </BentoCard>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 3: STAFF DIRECTORY, VIP/VVIP & 20 ANIMASI TITLE              */}
        {/* ================================================================ */}
        {tab === "directory" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Online/Offline Lookup & Actions (7 cols) */}
            <BentoCard className="lg:col-span-7 p-6" delay={0.02}>
              <h2 className="font-display text-base font-bold">
                Lookup Pemain Online / Offline (Username atau UserId)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--nss-text-muted)]">
                Kelola jabatan Staff, VIP/VVIP, Ban/Unban offline, dan 20 Animasi Title permanen langsung ke Roblox DataStore.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleLookup();
                }}
                className="mt-4 flex gap-2"
              >
                <input
                  type="text"
                  value={lookupQuery}
                  onChange={(e) => setLookupQuery(e.target.value)}
                  placeholder="Contoh: HAAZZZ14 atau 9143744847..."
                  className="h-11 flex-1 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3.5 text-xs outline-none focus:border-[#967DFF]"
                />
                <button
                  type="submit"
                  disabled={lookupLoading}
                  className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] px-5 text-xs font-semibold text-[var(--nss-accent-btn-fg)]"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span>{lookupLoading ? "Mencari..." : "Cari Akun"}</span>
                </button>
              </form>

              {lookupTarget && (
                <div className="mt-5 space-y-5 rounded-2xl nss-inset p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {lookupTarget.avatarUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={lookupTarget.avatarUrl}
                          alt={lookupTarget.username}
                          className="h-12 w-12 rounded-xl border border-[var(--nss-border)] object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[var(--nss-border)] bg-[var(--nss-surface)] font-display text-sm font-bold">
                          {lookupTarget.username.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-bold">{lookupTarget.displayName}</p>
                        <p className="font-mono-num text-xs text-[var(--nss-text-muted)]">
                          @{lookupTarget.username} · ID {lookupTarget.userId}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <RoleBadge level={lookupTarget.roleLevel} size="sm" showLevel />
                      <VipBadge tier={lookupTarget.vipTier} />
                    </div>
                  </div>

                  {/* Role Assignment (Admin L2+) */}
                  {me.roleLevel >= PERMISSIONS.ManageStaff && !lookupTarget.isPermanent && (
                    <div className="border-t border-[var(--nss-border)] pt-4">
                      <p className="text-xs font-semibold">
                        Tetapkan Jabatan Staff (otomatis VVIP + hapus dari Leaderboard)
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {([0, 1, 2, 3, 4] as RoleLevel[])
                          .filter((lvl) => lvl < me.roleLevel)
                          .map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              disabled={busyAction === `role-${lvl}`}
                              onClick={() =>
                                void runDirectoryAction(`role-${lvl}`, {
                                  action: "SetStaffRole",
                                  userId: lookupTarget.userId,
                                  username: lookupTarget.username,
                                  displayName: lookupTarget.displayName,
                                  avatarUrl: lookupTarget.avatarUrl,
                                  level: lvl,
                                })
                              }
                              className="cursor-pointer rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-surface)] px-3 py-1.5 text-xs font-semibold transition-all hover:border-[#967DFF]"
                            >
                              {lvl === 0 ? "Cabut Staff (Tamu)" : `Set ${ROLES[lvl].name} (L${lvl})`}
                            </button>
                          ))}
                      </div>
                    </div>
                  )}

                  {/* VIP / VVIP Switcher (Guard L1+) */}
                  <div className="border-t border-[var(--nss-border)] pt-4">
                    <p className="text-xs font-semibold">Status Membership VIP / VVIP</p>
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {(["None", "VIP", "VVIP"] as const).map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() =>
                            void runDirectoryAction(`vip-${tier}`, {
                              action: "SetVIPTier",
                              userId: lookupTarget.userId,
                              username: lookupTarget.username,
                              tier,
                            })
                          }
                          className={`cursor-pointer rounded-xl border px-3.5 py-1.5 text-xs font-semibold ${
                            lookupTarget.vipTier === tier
                              ? "border-[#EEC05C] bg-[#EEC05C]/15 text-[#EEC05C]"
                              : "border-[var(--nss-border-strong)] bg-[var(--nss-surface)]"
                          }`}
                        >
                          {tier === "None" ? "Reguler" : tier}
                        </button>
                      ))}

                      {me.roleLevel >= 3 && !lookupTarget.isPermanent && (
                        <button
                          type="button"
                          onClick={() =>
                            void dispatchCommand("unban-offline", {
                              commandType: "UnbanPlayer",
                              targetUserId: lookupTarget.userId,
                              targetLabel: `@${lookupTarget.username}`,
                              payload: { reason: "Unban via NSS Web Control" },
                            })
                          }
                          className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#44D298]/40 bg-[#44D298]/10 px-3 py-1.5 text-xs font-semibold text-[#44D298]"
                        >
                          <UserCheck className="h-3.5 w-3.5" /> Unban Akun
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 20 Animasi Title Matrix (Guard L1+) */}
                  <div className="border-t border-[var(--nss-border)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-semibold">
                        20 Animasi Custom Title ({lookupTarget.ownedAnimTitles.length}/20 dimiliki)
                      </p>
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void runDirectoryAction("anim-grant-all", {
                              action: "SetAnimTitles",
                              userId: lookupTarget.userId,
                              username: lookupTarget.username,
                              mode: "grant",
                              animIds: ["ALL"],
                            })
                          }
                          className="cursor-pointer rounded-lg border border-[#44D298]/40 bg-[#44D298]/12 px-2.5 py-1 text-[11px] font-semibold text-[#44D298]"
                        >
                          Give Semua (20)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void runDirectoryAction("anim-revoke-all", {
                              action: "SetAnimTitles",
                              userId: lookupTarget.userId,
                              username: lookupTarget.username,
                              mode: "revoke",
                              animIds: ["ALL"],
                            })
                          }
                          className="cursor-pointer rounded-lg border border-[#FF453A]/35 bg-[#FF453A]/10 px-2.5 py-1 text-[11px] font-semibold text-[#FF453A]"
                        >
                          Cabut Semua
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {ANIM_TITLES.map((anim) => {
                        const owned = lookupTarget.ownedAnimTitles.includes(anim.id);
                        const checked = selectedAnims.includes(anim.id);
                        return (
                          <button
                            key={anim.id}
                            type="button"
                            onClick={() =>
                              setSelectedAnims((prev) =>
                                prev.includes(anim.id)
                                  ? prev.filter((x) => x !== anim.id)
                                  : [...prev, anim.id]
                              )
                            }
                            className={`flex cursor-pointer items-center justify-between rounded-xl border px-2.5 py-2 text-left text-[11px] transition-all ${
                              checked
                                ? "border-[#967DFF] bg-[#967DFF]/15"
                                : owned
                                ? "border-[#44D298]/35 bg-[#44D298]/10"
                                : "border-[var(--nss-border)] bg-[var(--nss-surface)]"
                            }`}
                          >
                            <span className="truncate font-medium">{anim.name}</span>
                            <span
                              className="ml-1.5 h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: anim.accent }}
                            />
                          </button>
                        );
                      })}
                    </div>

                    {selectedAnims.length > 0 && (
                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void runDirectoryAction("anim-grant-sel", {
                              action: "SetAnimTitles",
                              userId: lookupTarget.userId,
                              username: lookupTarget.username,
                              mode: "grant",
                              animIds: selectedAnims,
                            }).then(() => setSelectedAnims([]))
                          }
                          className="cursor-pointer rounded-xl bg-[var(--nss-accent-btn-bg)] px-3.5 py-1.5 text-xs font-semibold text-[var(--nss-accent-btn-fg)]"
                        >
                          Give {selectedAnims.length} Terpilih
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void runDirectoryAction("anim-revoke-sel", {
                              action: "SetAnimTitles",
                              userId: lookupTarget.userId,
                              username: lookupTarget.username,
                              mode: "revoke",
                              animIds: selectedAnims,
                            }).then(() => setSelectedAnims([]))
                          }
                          className="cursor-pointer rounded-xl border border-[#FF453A]/40 bg-[#FF453A]/10 px-3.5 py-1.5 text-xs font-semibold text-[#FF453A]"
                        >
                          Cabut {selectedAnims.length} Terpilih
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </BentoCard>

            {/* Registered Staff Directory (5 cols) */}
            <BentoCard className="lg:col-span-5 p-6" delay={0.06}>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold">
                  Direktori Staff Terdaftar
                </h2>
                <span className="font-mono-num text-xs text-[var(--nss-text-muted)]">
                  {data?.staffList.length ?? 0} akun
                </span>
              </div>

              <div className="mt-4 space-y-2">
                {(data?.staffList || []).map((st) => (
                  <div
                    key={st.roblox_user_id}
                    className="flex items-center justify-between rounded-xl nss-inset px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-bold">
                        {st.display_name}{" "}
                        <span className="font-mono-num font-normal text-[var(--nss-text-muted)]">
                          @{st.username}
                        </span>
                      </p>
                      <p className="font-mono-num text-[10px] text-[var(--nss-text-muted)]">
                        ID {st.roblox_user_id} {st.is_permanent ? "· PERMANEN" : ""}
                      </p>
                    </div>
                    <RoleBadge level={st.role_level} size="xs" showLevel />
                  </div>
                ))}
              </div>
            </BentoCard>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 4: BROADCAST, FAKE DONATE, WEB DJ & SOFT SHUTDOWN            */}
        {/* ================================================================ */}
        {tab === "broadcast" && me.roleLevel >= 2 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Pengumuman Resmi In-Game (12 cols) */}
            <BentoCard className="lg:col-span-12 p-6" delay={0.01}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-[#967DFF]" />
                  <h2 className="font-display text-base font-bold">
                    Kirim Pengumuman Map (100% Identik Banner In-Game)
                  </h2>
                </div>
                <span className="font-mono-num text-[11px] text-[var(--nss-text-muted)]">
                  Pengirim: {me.displayName} (@{me.username})
                </span>
              </div>
              <p className="mt-1 text-xs text-[var(--nss-text-muted)]">
                Otomatis memakai DisplayName asli, Avatar, Animated Role Badge, dan Background Animasi 12 FPS milik Anda (termasuk saat dikirim offline).
              </p>
              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                <select
                  value={announceTargetJobId}
                  onChange={(e) => setAnnounceTargetJobId(e.target.value)}
                  className="h-11 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs font-medium outline-none sm:w-56"
                >
                  <option value="ALL">Semua Server (Global)</option>
                  {(data?.servers || []).map((srv, idx) => (
                    <option key={srv.job_id} value={srv.job_id}>
                      Server #{idx + 1} ({srv.player_count}/{srv.max_players})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={140}
                  value={announceText}
                  onChange={(e) => setAnnounceText(e.target.value)}
                  placeholder="Tulis pesan pengumuman..."
                  className="h-11 flex-1 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3.5 text-xs outline-none focus:border-[#967DFF]"
                />
                <button
                  type="button"
                  disabled={announceText.trim().length < 2 || busyAction === "tab-announce"}
                  onClick={() =>
                    void dispatchCommand("tab-announce", {
                      commandType: "AnnounceGlobal",
                      targetJobId: announceTargetJobId === "ALL" ? null : announceTargetJobId,
                      targetLabel:
                        announceTargetJobId === "ALL"
                          ? "Semua Server (Global)"
                          : `Server ${announceTargetJobId.slice(0, 8)}...`,
                      payload: { message: announceText.trim() },
                    }).then(() => setAnnounceText(""))
                  }
                  className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] px-5 text-xs font-semibold text-[var(--nss-accent-btn-fg)] disabled:opacity-45"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{announceTargetJobId === "ALL" ? "Siarkan Global" : "Kirim ke Server"}</span>
                </button>
              </div>
            </BentoCard>

            {/* Fake Donate Visual Banner (6 cols) */}
            <BentoCard className="lg:col-span-6 p-6" delay={0.02}>
              <div className="flex items-center gap-2">
                <Crown className="h-4 w-4 text-[#EEC05C]" />
                <h2 className="font-display text-base font-bold">
                  Fake Donate Banner (Visual Only)
                </h2>
              </div>
              <p className="mt-1 text-xs text-[var(--nss-text-muted)]">
                Memunculkan notifikasi banner donasi di seluruh server tanpa mengubah DataStore / Leaderboard asli.
              </p>

              <div className="mt-4 space-y-3">
                <div className="flex gap-2">
                  {(["robux", "saweria"] as const).map((src) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => setFakeSource(src)}
                      className={`flex-1 cursor-pointer rounded-xl border py-2 text-xs font-semibold capitalize ${
                        fakeSource === src
                          ? "border-[#EEC05C] bg-[#EEC05C]/15 text-[#EEC05C]"
                          : "border-[var(--nss-border)] bg-[var(--nss-inset)]"
                      }`}
                    >
                      {src === "robux" ? "Robux (RBX)" : "Saweria (Rp)"}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={fakeName}
                    onChange={(e) => setFakeName(e.target.value)}
                    placeholder={`Nama pengirim (default: ${me.username})`}
                    className="h-10 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs outline-none"
                  />
                  <input
                    type="number"
                    min="1"
                    value={fakeAmount}
                    onChange={(e) => setFakeAmount(e.target.value)}
                    placeholder="Nominal"
                    className="h-10 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 font-mono-num text-xs outline-none"
                  />
                </div>

                <input
                  type="text"
                  maxLength={120}
                  value={fakeMsg}
                  onChange={(e) => setFakeMsg(e.target.value)}
                  placeholder="Pesan / kata-kata donasi..."
                  className="h-10 w-full rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs outline-none"
                />

                <button
                  type="button"
                  disabled={busyAction === "fake-donate"}
                  onClick={() =>
                    void dispatchCommand("fake-donate", {
                      commandType: "FakeDonate",
                      targetLabel: `Fake ${fakeSource.toUpperCase()} (${fakeAmount})`,
                      payload: {
                        source: fakeSource,
                        displayName: fakeName.trim() || me.username,
                        amount: Number(fakeAmount) || 100,
                        message: fakeMsg.trim() || "Terima kasih!",
                      },
                    })
                  }
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] text-xs font-semibold text-[var(--nss-accent-btn-fg)]"
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>Kirim Fake Donate ke Semua Server</span>
                </button>
              </div>
            </BentoCard>

            {/* Remote Web DJ Control (6 cols) */}
            <BentoCard className="lg:col-span-6 p-6" delay={0.06}>
              <div className="flex items-center gap-2">
                <Disc3 className="h-4 w-4 text-[#967DFF]" />
                <h2 className="font-display text-base font-bold">
                  Remote Club Auto-DJ Control
                </h2>
              </div>
              <p className="mt-1 text-xs text-[var(--nss-text-muted)]">
                Kontrol langsung lagu yang sedang diputar di jukebox server NSS secara real-time.
              </p>

              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void dispatchCommand("dj-skip", {
                      commandType: "MusicSkip",
                      targetLabel: "Club Auto-DJ",
                    })
                  }
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] py-2.5 text-xs font-semibold hover:border-[#967DFF]"
                >
                  <SkipForward className="h-4 w-4 text-[#967DFF]" /> Skip Lagu
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void dispatchCommand("dj-replay", {
                      commandType: "MusicReplay",
                      targetLabel: "Club Auto-DJ",
                    })
                  }
                  className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] py-2.5 text-xs font-semibold hover:border-[#5CA0FF]"
                >
                  <RotateCcw className="h-4 w-4 text-[#5CA0FF]" /> Replay Track
                </button>
              </div>

              <div className="mt-4 space-y-2.5 border-t border-[var(--nss-border)] pt-4">
                <p className="text-xs font-semibold">Putar Audio ID Langsung (Instant Override)</p>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={djAudioId}
                    onChange={(e) => setDjAudioId(e.target.value)}
                    placeholder="Roblox Audio Asset ID"
                    className="h-10 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 font-mono-num text-xs outline-none"
                  />
                  <input
                    type="text"
                    value={djTitle}
                    onChange={(e) => setDjTitle(e.target.value)}
                    placeholder="Judul Lagu (opsional)"
                    className="h-10 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs outline-none"
                  />
                </div>
                <button
                  type="button"
                  disabled={!djAudioId.trim()}
                  onClick={() =>
                    void dispatchCommand("dj-play", {
                      commandType: "MusicPlayCustom",
                      targetLabel: djTitle.trim() || `Audio #${djAudioId}`,
                      payload: { audioId: djAudioId.trim(), title: djTitle.trim() },
                    })
                  }
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--nss-accent-btn-bg)] text-xs font-semibold text-[var(--nss-accent-btn-fg)] disabled:opacity-45"
                >
                  <Music className="h-3.5 w-3.5" /> Putar Sekarang di Semua Server
                </button>
              </div>
            </BentoCard>

            {/* Soft Shutdown (Founder L4+ & Dev L5) */}
            {me.roleLevel >= PERMISSIONS.SoftShutdown && (
              <BentoCard className="lg:col-span-12 p-6 border-[#FF453A]/25" delay={0.1}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Power className="h-4 w-4 text-[#FF453A]" />
                    <h2 className="font-display text-base font-bold text-[#FF453A]">
                      Soft Server Restart / Maintenance Shutdown
                    </h2>
                  </div>
                  <RoleBadge level={4} size="xs" />
                </div>
                <p className="mt-1 text-xs text-[var(--nss-text-muted)]">
                  Mengumumkan hitung mundur 5 detik lalu mengeluarkan seluruh pemain non-Developer secara aman untuk pembaruan map.
                </p>
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={shutdownReason}
                    onChange={(e) => setShutdownReason(e.target.value)}
                    className="h-10 flex-1 rounded-xl border border-[#FF453A]/30 bg-[var(--nss-inset)] px-3.5 text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        window.confirm(
                          "PERINGATAN: Anda akan melakukan Soft Shutdown pada seluruh server aktif NSS. Lanjutkan?"
                        )
                      ) {
                        void dispatchCommand("soft-shutdown", {
                          commandType: "SoftShutdown",
                          targetLabel: "ALL SERVERS",
                          payload: { reason: shutdownReason },
                        });
                      }
                    }}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#FF453A]/50 bg-[#FF453A]/15 px-5 text-xs font-semibold text-[#FF453A] hover:bg-[#FF453A]/25"
                  >
                    <Power className="h-3.5 w-3.5" /> Eksekusi Soft Restart
                  </button>
                </div>
              </BentoCard>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 5: CUSTOM MUSIC & DANCE CATALOG REAL-TIME                    */}
        {/* ================================================================ */}
        {tab === "catalog" && me.roleLevel >= 2 && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Custom Music (6 cols) */}
            <BentoCard className="lg:col-span-6 p-6" delay={0.02}>
              <h2 className="font-display text-base font-bold">
                Katalog Musik Custom ({data?.customMusic.length ?? 0})
              </h2>
              <div className="mt-4 space-y-2.5">
                <input
                  type="text"
                  value={musicTitle}
                  onChange={(e) => setMusicTitle(e.target.value)}
                  placeholder="Judul Lagu (2–48 karakter)"
                  className="h-10 w-full rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={musicArtist}
                    onChange={(e) => setMusicArtist(e.target.value)}
                    placeholder="Artis / DJ"
                    className="h-10 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs outline-none"
                  />
                  <input
                    type="text"
                    value={musicAudioId}
                    onChange={(e) => setMusicAudioId(e.target.value)}
                    placeholder="Audio Asset ID"
                    className="h-10 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 font-mono-num text-xs outline-none"
                  />
                </div>
                <select
                  value={musicColId}
                  onChange={(e) => setMusicColId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs outline-none"
                >
                  {MUSIC_COLLECTIONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!musicTitle.trim() || !musicAudioId.trim()}
                  onClick={() =>
                    void runDirectoryAction("add-music", {
                      action: "AddCustomMusic",
                      title: musicTitle.trim(),
                      artist: musicArtist.trim() || me.username,
                      audioId: musicAudioId.trim(),
                      collectionId: musicColId,
                    }).then(() => {
                      setMusicTitle("");
                      setMusicAudioId("");
                    })
                  }
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-xl bg-[var(--nss-accent-btn-bg)] text-xs font-semibold text-[var(--nss-accent-btn-fg)] disabled:opacity-45"
                >
                  + Tambah Musik Real-Time ke Map
                </button>
              </div>

              <div className="mt-5 max-h-[260px] space-y-2 overflow-y-auto">
                {(data?.customMusic || []).map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-xl nss-inset px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{m.title}</p>
                      <p className="truncate font-mono-num text-[10px] text-[var(--nss-text-muted)]">
                        {m.artist} · {m.soundId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void runDirectoryAction(`del-m-${m.id}`, {
                          action: "RemoveCustomMusic",
                          id: m.id,
                        })
                      }
                      className="ml-2 cursor-pointer rounded-lg p-1.5 text-[#FF453A] hover:bg-[#FF453A]/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </BentoCard>

            {/* Custom Dances & Emotes (6 cols) */}
            <BentoCard className="lg:col-span-6 p-6" delay={0.06}>
              <h2 className="font-display text-base font-bold">
                Katalog Dance &amp; Emote ({data?.customDances.length ?? 0})
              </h2>
              <div className="mt-4 space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={danceName}
                    onChange={(e) => setDanceName(e.target.value)}
                    placeholder="Nama Gerakan"
                    className="h-10 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs outline-none"
                  />
                  <select
                    value={danceCategory}
                    onChange={(e) => setDanceCategory(e.target.value as "Dance" | "Emote")}
                    className="h-10 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 text-xs outline-none"
                  >
                    <option value="Dance">Dance</option>
                    <option value="Emote">Emote</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={danceR15}
                    onChange={(e) => setDanceR15(e.target.value)}
                    placeholder="Animation ID R15"
                    className="h-10 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 font-mono-num text-xs outline-none"
                  />
                  <input
                    type="text"
                    value={danceR6}
                    onChange={(e) => setDanceR6(e.target.value)}
                    placeholder="Animation ID R6 (opsional)"
                    className="h-10 rounded-xl border border-[var(--nss-border-strong)] bg-[var(--nss-inset)] px-3 font-mono-num text-xs outline-none"
                  />
                </div>
                <div className="flex items-center justify-between rounded-xl nss-inset px-3.5 py-2.5">
                  <span className="text-xs font-medium">Loop Animasi Terus-Menerus</span>
                  <NssSwitch checked={danceLooped} onChange={setDanceLooped} />
                </div>
                <button
                  type="button"
                  disabled={!danceName.trim() || !danceR15.trim()}
                  onClick={() =>
                    void runDirectoryAction("add-dance", {
                      action: "AddCustomDance",
                      name: danceName.trim(),
                      category: danceCategory,
                      r15Id: danceR15.trim(),
                      r6Id: danceR6.trim() || undefined,
                      looped: danceLooped,
                    }).then(() => {
                      setDanceName("");
                      setDanceR15("");
                      setDanceR6("");
                    })
                  }
                  className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-xl bg-[var(--nss-accent-btn-bg)] text-xs font-semibold text-[var(--nss-accent-btn-fg)] disabled:opacity-45"
                >
                  + Tambah Dance / Emote Real-Time
                </button>
              </div>

              <div className="mt-5 max-h-[260px] space-y-2 overflow-y-auto">
                {(data?.customDances || []).map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between rounded-xl nss-inset px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {d.name}{" "}
                        <span className="font-mono-num text-[10px] text-[var(--nss-text-muted)]">
                          ({d.category})
                        </span>
                      </p>
                      <p className="truncate font-mono-num text-[10px] text-[var(--nss-text-muted)]">
                        {d.r15}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void runDirectoryAction(`del-d-${d.id}`, {
                          action: "RemoveCustomDance",
                          id: d.id,
                        })
                      }
                      className="ml-2 cursor-pointer rounded-lg p-1.5 text-[#FF453A] hover:bg-[#FF453A]/15"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </BentoCard>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 6: AUDIT TRAIL & SAWERIA HISTORY                             */}
        {/* ================================================================ */}
        {tab === "audit" && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <BentoCard className="lg:col-span-8 p-6" delay={0.02}>
              <h2 className="font-display text-base font-bold">
                Audit Trail Staff (Supabase PostgreSQL)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--nss-text-muted)]">
                Setiap login, penolakan akses, dan eksekusi kontrol web tercatat otomatis.
              </p>

              <div className="mt-4 max-h-[460px] space-y-2 overflow-y-auto pr-1">
                {(data?.auditLogs || []).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl nss-inset px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <RoleBadge level={log.actor_role_level} size="xs" />
                      <div>
                        <p className="font-semibold">
                          @{log.actor_username}{" "}
                          <span className="font-mono-num text-[11px] text-[#967DFF]">
                            {log.action}
                          </span>
                        </p>
                        {log.target_label && (
                          <p className="text-[11px] text-[var(--nss-text-muted)]">
                            Target: {log.target_label}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 font-mono-num text-[10px]">
                      <span className={log.success ? "text-[#44D298]" : "text-[#FF453A]"}>
                        {log.success ? "OK" : "DENIED"}
                      </span>
                      <span className="text-[var(--nss-text-muted)]">
                        {formatTime(log.created_at)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </BentoCard>

            <BentoCard className="lg:col-span-4 p-6" delay={0.06}>
              <h2 className="font-display text-base font-bold">
                Riwayat Saweria Webhook
              </h2>
              <p className="mt-0.5 text-xs text-[var(--nss-text-muted)]">
                Endpoint: <code className="font-mono-num">/api/webhooks/saweria</code>
              </p>

              <div className="mt-4 space-y-2">
                {(data?.saweriaDonations || []).length === 0 ? (
                  <div className="rounded-xl nss-inset p-5 text-center text-xs text-[var(--nss-text-muted)]">
                    Belum ada donasi masuk melalui endpoint Saweria Vercel.
                  </div>
                ) : (
                  (data?.saweriaDonations || []).map((don) => (
                    <div key={don.id} className="rounded-xl nss-inset p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold">{don.donator_name}</span>
                        <span className="font-mono-num font-semibold text-[#44D298]">
                          Rp {don.amount_raw.toLocaleString("id-ID")}
                        </span>
                      </div>
                      {don.message && (
                        <p className="mt-1 text-[11px] text-[var(--nss-text-muted)]">
                          &ldquo;{don.message}&rdquo;
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </BentoCard>
          </div>
        )}
      </div>
    </div>
  );
}
