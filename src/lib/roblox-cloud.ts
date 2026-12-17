import {
  NSS_EXPERIENCE,
  PERMANENT_DEVELOPERS,
  getRoleMeta,
  type RoleLevel,
} from "./nss-config";
import { getSupabaseAdmin } from "./supabase-admin";

export interface StaffDirectoryEntry {
  userId: number;
  username: string;
  level: number;
}

export interface VerifiedStaffResult {
  allowed: boolean;
  userId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  roleLevel: RoleLevel;
  roleName: string;
  isPermanent: boolean;
  source: "permanent_dev" | "roblox_datastore" | "supabase_mirror" | "none";
}

function getUniverseId(): string {
  return process.env.ROBLOX_UNIVERSE_ID || String(NSS_EXPERIENCE.universeId);
}

function getOpenCloudKey(): string | null {
  const key = process.env.ROBLOX_OPEN_CLOUD_API_KEY;
  if (!key || key.includes("your_")) return null;
  return key;
}

export function hasOpenCloudKey(): boolean {
  return Boolean(getOpenCloudKey());
}

/**
 * Read a JSON entry from Roblox Open Cloud Standard DataStore API v1
 */
export async function getDataStoreEntry<T = unknown>(
  datastoreName: string,
  entryKey: string
): Promise<{ ok: boolean; data: T | null; status: number; error?: string }> {
  const apiKey = getOpenCloudKey();
  if (!apiKey) {
    return { ok: false, data: null, status: 0, error: "ROBLOX_OPEN_CLOUD_API_KEY belum dikonfigurasi." };
  }

  const universeId = getUniverseId();
  const url = new URL(
    `https://apis.roblox.com/datastores/v1/universes/${universeId}/standard-datastores/datastore/entries/entry`
  );
  url.searchParams.set("datastoreName", datastoreName);
  url.searchParams.set("entryKey", entryKey);

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: { "x-api-key": apiKey },
      cache: "no-store",
    });

    if (res.status === 404) {
      return { ok: true, data: null, status: 404 };
    }
    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, data: null, status: res.status, error: txt.slice(0, 220) };
    }

    const parsed = (await res.json()) as T;
    return { ok: true, data: parsed, status: res.status };
  } catch (err) {
    return {
      ok: false,
      data: null,
      status: 500,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

/**
 * Write a JSON entry to Roblox Open Cloud Standard DataStore API v1
 */
export async function setDataStoreEntry(
  datastoreName: string,
  entryKey: string,
  value: unknown
): Promise<{ ok: boolean; status: number; error?: string }> {
  const apiKey = getOpenCloudKey();
  if (!apiKey) {
    return { ok: false, status: 0, error: "ROBLOX_OPEN_CLOUD_API_KEY belum dikonfigurasi." };
  }

  const universeId = getUniverseId();
  const url = new URL(
    `https://apis.roblox.com/datastores/v1/universes/${universeId}/standard-datastores/datastore/entries/entry`
  );
  url.searchParams.set("datastoreName", datastoreName);
  url.searchParams.set("entryKey", entryKey);

  try {
    const bodyStr = JSON.stringify(value);
    const res = await fetch(url.toString(), {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: bodyStr,
      cache: "no-store",
    });

    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, status: res.status, error: txt.slice(0, 240) };
    }
    return { ok: true, status: res.status };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

/**
 * Publish a real-time message to all active NSS servers via Open Cloud MessagingService
 */
export async function publishMessagingTopic(
  topic: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; status: number; error?: string }> {
  const apiKey = getOpenCloudKey();
  if (!apiKey) {
    return { ok: false, status: 0, error: "ROBLOX_OPEN_CLOUD_API_KEY belum dikonfigurasi." };
  }

  const universeId = getUniverseId();
  const endpoint = `https://apis.roblox.com/messaging-service/v1/universes/${universeId}/topics/${encodeURIComponent(
    topic
  )}`;

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message: JSON.stringify(payload) }),
      cache: "no-store",
    });

    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, status: res.status, error: txt.slice(0, 240) };
    }
    return { ok: true, status: res.status };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

/**
 * Official Roblox Open Cloud v2 Ban / Unban (User Restrictions API)
 */
export async function setRobloxUserBan(params: {
  userId: number;
  active: boolean;
  displayReason: string;
  privateReason: string;
  durationSeconds?: number | null;
  excludeAltAccounts?: boolean;
}): Promise<{ ok: boolean; status: number; error?: string }> {
  const apiKey = getOpenCloudKey();
  if (!apiKey) {
    return { ok: false, status: 0, error: "ROBLOX_OPEN_CLOUD_API_KEY belum dikonfigurasi." };
  }

  const universeId = getUniverseId();
  const endpoint = `https://apis.roblox.com/cloud/v2/universes/${universeId}/user-restrictions/${params.userId}`;
  const gameJoinRestriction: Record<string, unknown> = {
    active: params.active,
    displayReason: params.displayReason.slice(0, 400),
    privateReason: params.privateReason.slice(0, 400),
    excludeAltAccounts: Boolean(params.excludeAltAccounts),
  };
  if (params.active && params.durationSeconds && params.durationSeconds > 0) {
    gameJoinRestriction.duration = `${Math.floor(params.durationSeconds)}s`;
  }

  try {
    const res = await fetch(endpoint, {
      method: "PATCH",
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ gameJoinRestriction }),
      cache: "no-store",
    });

    if (!res.ok) {
      const txt = await res.text();
      return { ok: false, status: res.status, error: txt.slice(0, 260) };
    }
    return { ok: true, status: res.status };
  } catch (err) {
    return {
      ok: false,
      status: 500,
      error: err instanceof Error ? err.message : "Network error",
    };
  }
}

/**
 * Resolve any Roblox Username or UserId + avatar headshot
 */
export async function resolveRobloxUser(query: string): Promise<{
  userId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
} | null> {
  const clean = query.trim().replace(/^@/, "");
  if (!clean) return null;

  let userId: number | null = null;
  let username = "";
  let displayName = "";

  if (/^\d+$/.test(clean)) {
    const num = Number(clean);
    const res = await fetch(`https://users.roblox.com/v1/users/${num}`, { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: number; name?: string; displayName?: string };
    if (!data.id || !data.name) return null;
    userId = data.id;
    username = data.name;
    displayName = data.displayName || data.name;
  } else {
    const res = await fetch("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: Array<{ id: number; name: string; displayName: string }>;
    };
    const match = json.data?.[0];
    if (!match) return null;
    userId = match.id;
    username = match.name;
    displayName = match.displayName || match.name;
  }

  let avatarUrl: string | null = null;
  try {
    const thumbRes = await fetch(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=150x150&format=Png&isCircular=false`,
      { cache: "no-store" }
    );
    if (thumbRes.ok) {
      const thumbJson = (await thumbRes.json()) as {
        data?: Array<{ imageUrl?: string }>;
      };
      avatarUrl = thumbJson.data?.[0]?.imageUrl || null;
    }
  } catch {
    avatarUrl = null;
  }

  return { userId, username, displayName, avatarUrl };
}

/**
 * 3-Layer Authoritative Role Verification Gate:
 * 1. Permanent Developers (Config.PermanentDevelopers: HAAZZZ14 = 9143744847)
 * 2. Roblox Open Cloud DataStore ClubAdmin_Staff_v1 -> StaffDirectory_v1
 * 3. Supabase staff_registry mirror fallback
 */
export async function verifyStaffRoleFromMap(params: {
  userId: number;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
}): Promise<VerifiedStaffResult> {
  const { userId, username, displayName, avatarUrl = null } = params;

  // Layer 1: Permanent Developer (always Level 5 & immune)
  if (PERMANENT_DEVELOPERS[userId]) {
    return {
      allowed: true,
      userId,
      username,
      displayName,
      avatarUrl,
      roleLevel: 5,
      roleName: "Developer",
      isPermanent: true,
      source: "permanent_dev",
    };
  }

  // Layer 2: Live Roblox Map DataStore ClubAdmin_Staff_v1 / StaffDirectory_v1
  const dsRes = await getDataStoreEntry<Record<string, StaffDirectoryEntry>>(
    "ClubAdmin_Staff_v1",
    "StaffDirectory_v1"
  );
  if (dsRes.ok && dsRes.data && typeof dsRes.data === "object") {
    const entry = dsRes.data[String(userId)];
    if (entry && typeof entry.level === "number" && entry.level >= 1) {
      const clamped = Math.min(4, Math.max(1, Math.floor(entry.level))) as RoleLevel;
      return {
        allowed: true,
        userId,
        username,
        displayName,
        avatarUrl,
        roleLevel: clamped,
        roleName: getRoleMeta(clamped).name,
        isPermanent: false,
        source: "roblox_datastore",
      };
    }
    // DataStore responded authoritatively and user is NOT in StaffDirectory_v1 -> Deny!
    return {
      allowed: false,
      userId,
      username,
      displayName,
      avatarUrl,
      roleLevel: 0,
      roleName: "Tamu",
      isPermanent: false,
      source: "roblox_datastore",
    };
  }

  // Layer 3: Supabase Mirror Fallback (when Open Cloud API key isn't configured yet)
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data } = await supabase
      .from("staff_registry")
      .select("role_level, role_name, is_permanent")
      .eq("roblox_user_id", userId)
      .maybeSingle();

    if (data && data.role_level >= 1) {
      const clamped = Math.min(5, Math.max(1, Number(data.role_level))) as RoleLevel;
      return {
        allowed: true,
        userId,
        username,
        displayName,
        avatarUrl,
        roleLevel: clamped,
        roleName: getRoleMeta(clamped).name,
        isPermanent: Boolean(data.is_permanent),
        source: "supabase_mirror",
      };
    }
  }

  return {
    allowed: false,
    userId,
    username,
    displayName,
    avatarUrl,
    roleLevel: 0,
    roleName: "Tamu",
    isPermanent: false,
    source: "none",
  };
}
