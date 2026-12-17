import type { RoleLevel } from "./nss-config";

export interface StudioRoleSheetSpec {
  level: RoleLevel;
  label: string;
  sheetUrl: string;
  top: string;
  mid: string;
  bot: string;
  outline: string;
  accentGlow: string;
  cardBg: string;
}

export interface StudioDisplayNameBgSpec {
  id: string;
  name: string;
  sheetUrl: string;
  top: string;
  mid: string;
  bot: string;
  outline: string;
  font: "Default" | "Royal" | "HeavyItalic" | "Rounded" | "Arcade";
}

/**
 * 1:1 Replica of ReplicatedStorage.ClubTitles.Config.RoleSheets
 * Each sprite is a 3-column x 16-row (24-frame, 12 FPS) 2-layer PNG (rows 0-7 back, rows 8-15 front overlay)
 */
export const STUDIO_ROLE_SHEETS: Record<1 | 2 | 3 | 4 | 5, StudioRoleSheetSpec> = {
  5: {
    level: 5,
    label: "DEVELOPER",
    sheetUrl: "/images/sprites/role_5.png",
    top: "#FFB6B6",
    mid: "#FF2A38",
    bot: "#A50E1C",
    outline: "#2A040A",
    accentGlow: "#FF2A38",
    cardBg: "/images/cards/bg_crimson_velvet_crystal.png",
  },
  4: {
    level: 4,
    label: "FOUNDER",
    sheetUrl: "/images/sprites/role_4.png",
    top: "#FFF8C0",
    mid: "#FFC024",
    bot: "#BA6C0C",
    outline: "#361C04",
    accentGlow: "#FFC024",
    cardBg: "/images/cards/bg_royal_obsidian_gold.png",
  },
  3: {
    level: 3,
    label: "MODERATOR",
    sheetUrl: "/images/sprites/role_3.png",
    top: "#AAFFBE",
    mid: "#28CD64",
    bot: "#0A783C",
    outline: "#00230F",
    accentGlow: "#28CD64",
    cardBg: "/images/cards/bg_emerald_carbon_luxury.png",
  },
  2: {
    level: 2,
    label: "ADMIN",
    sheetUrl: "/images/sprites/role_2.png",
    top: "#FFE2AC",
    mid: "#FF8020",
    bot: "#BC380A",
    outline: "#341004",
    accentGlow: "#FF8020",
    cardBg: "/images/cards/bg_chrome_gothic_chains.png",
  },
  1: {
    level: 1,
    label: "GUARD",
    sheetUrl: "/images/sprites/role_1.png",
    top: "#AAFAFF",
    mid: "#1EC8EB",
    bot: "#0A6EB9",
    outline: "#001932",
    accentGlow: "#1EC8EB",
    cardBg: "/images/cards/bg_cyber_holo_grid.png",
  },
};

/**
 * 1:1 Replica of ReplicatedStorage.ClubTitles.Config.DisplayNameBackgrounds (15 animated 12 FPS designs)
 */
export const STUDIO_DISPLAY_NAME_BGS: Record<string, StudioDisplayNameBgSpec> = {
  dn_panel_senja: {
    id: "dn_panel_senja",
    name: "Panel Senja",
    sheetUrl: "/images/sprites/dn_panel_senja.png",
    top: "#FFE8C4",
    mid: "#F2A25C",
    bot: "#A84E2A",
    outline: "#301208",
    font: "Royal",
  },
  dn_ombak_tosca: {
    id: "dn_ombak_tosca",
    name: "Ombak Tosca",
    sheetUrl: "/images/sprites/dn_ombak_tosca.png",
    top: "#C4FFF8",
    mid: "#2AD8CC",
    bot: "#0E7488",
    outline: "#04202A",
    font: "HeavyItalic",
  },
  dn_kunang_kunang: {
    id: "dn_kunang_kunang",
    name: "Kunang-Kunang",
    sheetUrl: "/images/sprites/dn_kunang_kunang.png",
    top: "#EEFFBC",
    mid: "#9AE458",
    bot: "#3A882C",
    outline: "#0E240C",
    font: "Royal",
  },
  dn_mentari_emas: {
    id: "dn_mentari_emas",
    name: "Mentari Emas",
    sheetUrl: "/images/sprites/dn_mentari_emas.png",
    top: "#FFF8C4",
    mid: "#FFC630",
    bot: "#BA6C0E",
    outline: "#361C04",
    font: "Royal",
  },
  dn_salju_es: {
    id: "dn_salju_es",
    name: "Salju Es",
    sheetUrl: "/images/sprites/dn_salju_es.png",
    top: "#F0FCFF",
    mid: "#9CDEFF",
    bot: "#448AD0",
    outline: "#0C1C3A",
    font: "Royal",
  },
  dn_hati_mawar: {
    id: "dn_hati_mawar",
    name: "Hati Mawar",
    sheetUrl: "/images/sprites/dn_hati_mawar.png",
    top: "#FFDEEE",
    mid: "#FF70AC",
    bot: "#C42A6C",
    outline: "#3A081E",
    font: "Rounded",
  },
  dn_equalizer_club: {
    id: "dn_equalizer_club",
    name: "Equalizer Club",
    sheetUrl: "/images/sprites/dn_equalizer_club.png",
    top: "#E4FFA8",
    mid: "#90F230",
    bot: "#309E14",
    outline: "#0C2606",
    font: "Arcade",
  },
  dn_pita_merah: {
    id: "dn_pita_merah",
    name: "Pita Merah",
    sheetUrl: "/images/sprites/dn_pita_merah.png",
    top: "#FFCCD0",
    mid: "#F8364C",
    bot: "#9E0E22",
    outline: "#30040C",
    font: "HeavyItalic",
  },
  dn_glitch_neon: {
    id: "dn_glitch_neon",
    name: "Glitch Neon",
    sheetUrl: "/images/sprites/dn_glitch_neon.png",
    top: "#FFC6F4",
    mid: "#FF40C0",
    bot: "#52C4FF",
    outline: "#24062A",
    font: "HeavyItalic",
  },
  dn_heksagon_emerald: {
    id: "dn_heksagon_emerald",
    name: "Heksagon Emerald",
    sheetUrl: "/images/sprites/dn_heksagon_emerald.png",
    top: "#C0FFE0",
    mid: "#2ADE94",
    bot: "#0E7C54",
    outline: "#042418",
    font: "Arcade",
  },
  dn_bintang_biru: {
    id: "dn_bintang_biru",
    name: "Bintang Biru",
    sheetUrl: "/images/sprites/dn_bintang_biru.png",
    top: "#CCEAFF",
    mid: "#3E98FF",
    bot: "#1648BC",
    outline: "#08143A",
    font: "HeavyItalic",
  },
  dn_petir_ungu: {
    id: "dn_petir_ungu",
    name: "Petir Ungu",
    sheetUrl: "/images/sprites/dn_petir_ungu.png",
    top: "#EAC4FF",
    mid: "#A84AFF",
    bot: "#5818B6",
    outline: "#1A0636",
    font: "HeavyItalic",
  },
  dn_garis_rose: {
    id: "dn_garis_rose",
    name: "Garis Rose",
    sheetUrl: "/images/sprites/dn_garis_rose.png",
    top: "#FFE2F2",
    mid: "#FF7EBC",
    bot: "#C0347E",
    outline: "#360A24",
    font: "Royal",
  },
  dn_bilah_perak: {
    id: "dn_bilah_perak",
    name: "Bilah Perak",
    sheetUrl: "/images/sprites/dn_bilah_perak.png",
    top: "#FFFFFF",
    mid: "#D6E0F0",
    bot: "#808CA4",
    outline: "#121622",
    font: "HeavyItalic",
  },
  dn_bintang_emas: {
    id: "dn_bintang_emas",
    name: "Bintang Emas",
    sheetUrl: "/images/sprites/dn_bintang_emas.png",
    top: "#FFF8C2",
    mid: "#FFC22A",
    bot: "#B86A0C",
    outline: "#341A04",
    font: "Royal",
  },
};

export function getStudioRoleSheet(level: number): StudioRoleSheetSpec | null {
  const lvl = Math.floor(level);
  if (lvl >= 5) return STUDIO_ROLE_SHEETS[5];
  if (lvl === 4) return STUDIO_ROLE_SHEETS[4];
  if (lvl === 3) return STUDIO_ROLE_SHEETS[3];
  if (lvl === 2) return STUDIO_ROLE_SHEETS[2];
  if (lvl === 1) return STUDIO_ROLE_SHEETS[1];
  return null;
}

export function getStudioDisplayNameBg(id?: string | null): StudioDisplayNameBgSpec | null {
  if (!id || id === "none") return null;
  return STUDIO_DISPLAY_NAME_BGS[id] || null;
}
