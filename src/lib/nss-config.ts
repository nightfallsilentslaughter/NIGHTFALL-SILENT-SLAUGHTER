export type RoleLevel = 0 | 1 | 2 | 3 | 4 | 5;

export interface RoleMeta {
  level: RoleLevel;
  name: string;
  color: string;
  bgDark: string;
  bgLight: string;
  textLight: string;
  permanent: boolean;
  summary: string;
}

export const NSS_EXPERIENCE = {
  name: "Nightfall Silent Slaughter",
  shortName: "NSS",
  universeId: 10779327435,
  placeId: 97182179856110,
  groupId: 1101887130,
  playUrl: "https://www.roblox.com/games/97182179856110",
  groupUrl: "https://www.roblox.com/communities/1101887130",
  controlTopic: "NSS_WebControl_v1",
  saweriaTopic: "NSS_SaweriaDonate",
  globalDonateTopic: "NSS_GlobalDonate",
} as const;

/**
 * Akun Developer Permanen & Kebal — sinkron 100% dengan ReplicatedStorage.ClubAdmin.Config
 */
export const PERMANENT_DEVELOPERS: Record<number, string> = {
  9143744847: "HAAZZZ14",
};

/**
 * Hierarki 5 Role Staff (+ Tamu = 0) — warna & aturan sinkron dengan map NSS
 */
export const ROLES: Record<RoleLevel, RoleMeta> = {
  5: {
    level: 5,
    name: "Developer",
    color: "#967DFF",
    bgDark: "rgba(150, 125, 255, 0.16)",
    bgLight: "#EBE6FF",
    textLight: "#5B3DF5",
    permanent: true,
    summary: "Akses penuh permanen & kebal perubahan, manajemen semua Staff, Server & Audit.",
  },
  4: {
    level: 4,
    name: "Founder",
    color: "#EEC05C",
    bgDark: "rgba(238, 192, 92, 0.16)",
    bgLight: "#FCF3DA",
    textLight: "#A27012",
    permanent: false,
    summary: "Kelola Moderator/Admin/Guard, Soft Restart Server, Broadcast, Ban, & Katalog.",
  },
  3: {
    level: 3,
    name: "Moderator",
    color: "#44D298",
    bgDark: "rgba(68, 210, 152, 0.16)",
    bgLight: "#DAF7EC",
    textLight: "#0E8A57",
    permanent: false,
    summary: "Kelola Admin/Guard, Kick & Ban Resmi, Moderasi Live, Broadcast, & Katalog.",
  },
  2: {
    level: 2,
    name: "Admin",
    color: "#5CA0FF",
    bgDark: "rgba(92, 160, 255, 0.16)",
    bgLight: "#E0EEFF",
    textLight: "#1D63D8",
    permanent: false,
    summary: "Tambah Guard, Jail/Freeze/Fly/Size, Global Announce, Fake Donate, & Katalog.",
  },
  1: {
    level: 1,
    name: "Guard",
    color: "#F2925C",
    bgDark: "rgba(242, 146, 92, 0.16)",
    bgLight: "#FDEBE0",
    textLight: "#C2561C",
    permanent: false,
    summary: "Monitor Server Live, Lookup Pemain, Give VIP/VVIP & Animasi Title, serta Warn.",
  },
  0: {
    level: 0,
    name: "Tamu",
    color: "#8E98AB",
    bgDark: "rgba(142, 152, 171, 0.14)",
    bgLight: "#E2E8F0",
    textLight: "#475569",
    permanent: false,
    summary: "Pemain publik (tidak memiliki akses ke Staff Command Center).",
  },
};

export const PERMISSIONS = {
  OpenPanel: 1,
  ManageVIP: 1,
  WarnPlayer: 1,
  ManageStaff: 2,
  ManageCatalog: 2,
  ModerateAdvanced: 2,
  Broadcast: 2,
  KickBan: 3,
  SoftShutdown: 4,
} as const;

export function getRoleMeta(level: number): RoleMeta {
  const clamped = Math.min(5, Math.max(0, Math.floor(level || 0))) as RoleLevel;
  return ROLES[clamped];
}

export function isPermanentDeveloper(userId: number): boolean {
  return Boolean(PERMANENT_DEVELOPERS[userId]);
}

/**
 * Aturan Kekebalan Hierarki Ketat (Anti-Abuse) — identik dengan ClubAdminServer.isImmuneFrom
 */
export function isTargetImmune(
  actorLevel: number,
  actorUserId: number,
  targetLevel: number,
  targetUserId: number
): boolean {
  if (targetUserId === actorUserId) return false;
  if (isPermanentDeveloper(targetUserId)) return true;
  return targetLevel >= actorLevel;
}

export const MUSIC_COLLECTIONS = [
  { id: "col_club", name: "Electro Club & Dance", accent: [139, 116, 255] },
  { id: "col_night", name: "Midnight Vibes", accent: [92, 160, 255] },
  { id: "col_lofi", name: "Lo-Fi & Chill", accent: [68, 210, 152] },
  { id: "col_bass", name: "Bass Boosted", accent: [242, 146, 92] },
  { id: "col_funk", name: "Phonk & Funk", accent: [238, 192, 92] },
] as const;

/**
 * 20 Animasi Custom Title resmi dari ReplicatedStorage.ClubTitles.Config
 */
export const ANIM_TITLES = [
  { id: "aurora", name: "Aurora Borealis", accent: "#28DCAA" },
  { id: "sinar_royal", name: "Sinar Royal", accent: "#F0BE3C" },
  { id: "galaksi", name: "Bintang Galaksi", accent: "#7858F5" },
  { id: "bara_lava", name: "Bara Lava", accent: "#FF6E14" },
  { id: "kisi_neon", name: "Kisi Neon", accent: "#00E6FF" },
  { id: "sakura", name: "Sakura", accent: "#FF96BE" },
  { id: "plasma", name: "Plasma", accent: "#E632C8" },
  { id: "berlian_mawar", name: "Berlian Mawar", accent: "#EEA290" },
  { id: "mahkota_royal", name: "Mahkota Royal", accent: "#FFC42A" },
  { id: "bulan_malam", name: "Bulan Malam", accent: "#96C3FF" },
  { id: "orbit_cyan", name: "Orbit Cyan", accent: "#24D8F5" },
  { id: "neon_magenta", name: "Neon Magenta", accent: "#FF30B8" },
  { id: "kristal_ungu", name: "Kristal Ungu", accent: "#9C4EFF" },
  { id: "ornamen_perak", name: "Ornamen Perak", accent: "#D2DCEC" },
  { id: "sayap_emas", name: "Sayap Emas", accent: "#FFC024" },
  { id: "sayap_biru", name: "Sayap Biru", accent: "#2EA2FF" },
  { id: "api_ungu", name: "Api Ungu", accent: "#B238FF" },
  { id: "halo_cyan", name: "Halo Cyan", accent: "#1CE0F2" },
  { id: "petir_merah", name: "Petir Merah", accent: "#FF2C3E" },
  { id: "bingkai_perak", name: "Bingkai Perak", accent: "#CCD6E8" },
] as const;
