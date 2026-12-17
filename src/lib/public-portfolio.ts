import {
  NSS_EXPERIENCE,
  PERMANENT_DEVELOPERS,
  getRoleMeta,
  type RoleLevel,
} from "./nss-config";
import { getDataStoreEntry, type StaffDirectoryEntry } from "./roblox-cloud";
import { getSupabaseAdmin, getSupabasePublicRead } from "./supabase-admin";

export interface PublicStaffMember {
  userId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  roleLevel: RoleLevel;
  roleName: string;
  dnBgSheet: string;
  customTitleText: string;
  isPermanent: boolean;
  isOnlineInMap: boolean;
}

export interface PublicPortfolioData {
  groupMemberCount: number | null;
  foundedDate: string;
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
  staffMembers: PublicStaffMember[];
}

async function fetchRobloxGroupMemberCount(): Promise<number | null> {
  try {
    const res = await fetch(
      `https://groups.roblox.com/v1/groups/${NSS_EXPERIENCE.groupId}`,
      { next: { revalidate: 120 } }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { memberCount?: number };
    return typeof json.memberCount === "number" ? json.memberCount : null;
  } catch {
    return null;
  }
}

async function batchHydrateRobloxProfiles(userIds: number[]): Promise<{
  usersById: Map<number, { username: string; displayName: string }>;
  avatarsById: Map<number, string>;
}> {
  const usersById = new Map<number, { username: string; displayName: string }>();
  const avatarsById = new Map<number, string>();
  if (userIds.length === 0) return { usersById, avatarsById };

  const uniqueIds = Array.from(new Set(userIds)).slice(0, 100);

  const [usersRes, thumbsRes] = await Promise.all([
    fetch("https://users.roblox.com/v1/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userIds: uniqueIds, excludeBannedUsers: false }),
      next: { revalidate: 300 },
    }).catch(() => null),
    fetch(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${uniqueIds.join(
        ","
      )}&size=150x150&format=Png&isCircular=false`,
      { next: { revalidate: 300 } }
    ).catch(() => null),
  ]);

  if (usersRes && usersRes.ok) {
    try {
      const json = (await usersRes.json()) as {
        data?: Array<{ id: number; name: string; displayName: string }>;
      };
      for (const u of json.data || []) {
        if (u.id) {
          usersById.set(u.id, {
            username: u.name || `User_${u.id}`,
            displayName: u.displayName || u.name || `User_${u.id}`,
          });
        }
      }
    } catch {
      // ignore parse failure
    }
  }

  if (thumbsRes && thumbsRes.ok) {
    try {
      const json = (await thumbsRes.json()) as {
        data?: Array<{ targetId: number; imageUrl?: string }>;
      };
      for (const t of json.data || []) {
        if (t.targetId && t.imageUrl) {
          avatarsById.set(t.targetId, t.imageUrl);
        }
      }
    } catch {
      // ignore parse failure
    }
  }

  return { usersById, avatarsById };
}

/**
 * Loads live public portfolio data for Nightfall Silent Slaughter:
 * - Official Roblox Group memberCount (Group 1101887130)
 * - Live Staff roster directly from map DataStore (ClubAdmin_Staff_v1) + PermanentDevelopers + Supabase mirror
 * - Hydrated Roblox DisplayName, Username, and Headshot Avatar URLs
 * - Live server pulse, now playing Auto-DJ, and non-staff Global Leaderboards
 */
export async function getPublicPortfolioData(): Promise<PublicPortfolioData> {
  const supabaseAdmin = getSupabaseAdmin();
  const supabasePublic = getSupabasePublicRead();
  const cutoff = new Date(Date.now() - 90_000).toISOString();

  const [groupMemberCount, staffDsRes, serversRes, lbRes, dbStaffRes, onlinePlayersRes] =
    await Promise.all([
      fetchRobloxGroupMemberCount(),
      getDataStoreEntry<Record<string, StaffDirectoryEntry>>(
        "ClubAdmin_Staff_v1",
        "StaffDirectory_v1"
      ),
      supabasePublic
        ? supabasePublic
            .from("live_servers")
            .select("job_id, player_count, now_playing_music")
            .gte("last_heartbeat_at", cutoff)
            .order("player_count", { ascending: false })
        : Promise.resolve({ data: [] }),
      supabasePublic
        ? supabasePublic.from("leaderboard_snapshots").select("kind, entries")
        : Promise.resolve({ data: [] }),
      supabaseAdmin
        ? supabaseAdmin
            .from("staff_registry")
            .select("roblox_user_id, username, display_name, avatar_url, role_level, is_permanent")
            .gte("role_level", 1)
        : Promise.resolve({ data: [] }),
      supabaseAdmin
        ? supabaseAdmin.from("live_players").select("roblox_user_id, job_id")
        : Promise.resolve({ data: [] }),
    ]);

  const servers = serversRes.data || [];
  const activeJobIds = new Set(servers.map((s) => s.job_id));
  const onlinePlayers = servers.reduce((sum, s) => sum + (Number(s.player_count) || 0), 0);
  const topServer = servers[0];
  const nowPlaying =
    topServer?.now_playing_music && Object.keys(topServer.now_playing_music).length > 0
      ? (topServer.now_playing_music as PublicPortfolioData["nowPlaying"])
      : null;

  const lbRows = lbRes.data || [];
  const topDonate =
    (lbRows.find((r) => r.kind === "top_donate")?.entries as Array<{
      userId: number;
      username: string;
      value: number;
    }>) || [];
  const topLike =
    (lbRows.find((r) => r.kind === "top_like")?.entries as Array<{
      userId: number;
      username: string;
      value: number;
    }>) || [];

  const onlineUserIds = new Set<number>();
  for (const lp of onlinePlayersRes.data || []) {
    if (activeJobIds.has(lp.job_id) && lp.roblox_user_id) {
      onlineUserIds.add(Number(lp.roblox_user_id));
    }
  }

  // Merge authoritative Staff Roster: PermanentDevelopers + Map DataStore + Supabase mirror
  const rosterMap = new Map<
    number,
    {
      userId: number;
      username: string;
      displayName: string;
      avatarUrl: string | null;
      roleLevel: RoleLevel;
      isPermanent: boolean;
    }
  >();

  // 1. Permanent Developers (always present & Level 5)
  for (const [uidStr, uname] of Object.entries(PERMANENT_DEVELOPERS)) {
    const uid = Number(uidStr);
    rosterMap.set(uid, {
      userId: uid,
      username: uname,
      displayName: uname,
      avatarUrl: null,
      roleLevel: 5,
      isPermanent: true,
    });
  }

  // 2. Authoritative Map DataStore ClubAdmin_Staff_v1 -> StaffDirectory_v1
  if (staffDsRes.ok && staffDsRes.data && typeof staffDsRes.data === "object") {
    for (const rec of Object.values(staffDsRes.data)) {
      if (rec && typeof rec.userId === "number" && typeof rec.level === "number" && rec.level >= 1) {
        if (!PERMANENT_DEVELOPERS[rec.userId]) {
          const lvl = Math.min(4, Math.max(1, Math.floor(rec.level))) as RoleLevel;
          rosterMap.set(rec.userId, {
            userId: rec.userId,
            username: rec.username || `User_${rec.userId}`,
            displayName: rec.username || `User_${rec.userId}`,
            avatarUrl: null,
            roleLevel: lvl,
            isPermanent: false,
          });
        }
      }
    }
  } else {
    // Fallback to Supabase staff_registry only if Open Cloud DataStore was unreachable
    for (const row of dbStaffRes.data || []) {
      const uid = Number(row.roblox_user_id);
      if (uid > 0 && row.role_level >= 1 && !rosterMap.has(uid)) {
        const lvl = Math.min(5, Math.max(1, Number(row.role_level))) as RoleLevel;
        rosterMap.set(uid, {
          userId: uid,
          username: row.username || `User_${uid}`,
          displayName: row.display_name || row.username || `User_${uid}`,
          avatarUrl: row.avatar_url || null,
          roleLevel: lvl,
          isPermanent: Boolean(row.is_permanent),
        });
      }
    }
  }

  // Enrich cached avatar/displayName from Supabase if available
  const dbCacheById = new Map<number, { displayName?: string; avatarUrl?: string | null }>();
  for (const row of dbStaffRes.data || []) {
    dbCacheById.set(Number(row.roblox_user_id), {
      displayName: row.display_name,
      avatarUrl: row.avatar_url,
    });
  }

  const allStaffIds = Array.from(rosterMap.keys());
  const [{ usersById, avatarsById }, titleEntries] = await Promise.all([
    batchHydrateRobloxProfiles(allStaffIds),
    Promise.all(
      allStaffIds.map(async (uid) => {
        const res = await getDataStoreEntry<{ dnBgSheet?: string; text?: string }>(
          "ClubTitles_v1",
          `T_${uid}`
        );
        return {
          uid,
          dnBgSheet:
            res.ok && res.data && typeof res.data.dnBgSheet === "string"
              ? res.data.dnBgSheet
              : "none",
          customTitleText:
            res.ok && res.data && typeof res.data.text === "string"
              ? res.data.text
              : "",
        };
      })
    ),
  ]);

  const titleById = new Map(titleEntries.map((t) => [t.uid, t]));

  const staffMembers: PublicStaffMember[] = allStaffIds
    .map((uid) => {
      const entry = rosterMap.get(uid)!;
      const liveProfile = usersById.get(uid);
      const dbCached = dbCacheById.get(uid);
      const titleInfo = titleById.get(uid);
      const roleMeta = getRoleMeta(entry.roleLevel);

      return {
        userId: uid,
        username: liveProfile?.username || entry.username,
        displayName:
          liveProfile?.displayName || dbCached?.displayName || entry.displayName,
        avatarUrl: avatarsById.get(uid) || dbCached?.avatarUrl || entry.avatarUrl,
        roleLevel: roleMeta.level,
        roleName: roleMeta.name,
        dnBgSheet: titleInfo?.dnBgSheet || "none",
        customTitleText: titleInfo?.customTitleText || "",
        isPermanent: entry.isPermanent,
        isOnlineInMap: onlineUserIds.has(uid),
      };
    })
    .sort((a, b) => {
      if (b.roleLevel !== a.roleLevel) return b.roleLevel - a.roleLevel;
      return a.displayName.localeCompare(b.displayName);
    });

  return {
    groupMemberCount,
    foundedDate: "02 Okt 2025",
    onlinePlayers,
    activeServers: servers.length,
    nowPlaying,
    topDonate,
    topLike,
    bridgeConnected: servers.length > 0,
    staffMembers,
  };
}
