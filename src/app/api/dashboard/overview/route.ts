import { NextResponse } from "next/server";
import { getDataStoreEntry, hasOpenCloudKey } from "@/lib/roblox-cloud";
import { getAuthenticatedStaff } from "@/lib/session";
import { getSupabaseAdmin, getSupabaseConfigStatus } from "@/lib/supabase-admin";

export async function GET() {
  const staff = await getAuthenticatedStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const cutoff = new Date(Date.now() - 90_000).toISOString();

  const [
    serversRes,
    playersRes,
    staffRes,
    commandsRes,
    auditsRes,
    donationsRes,
    customMusicRes,
    customDancesRes,
  ] = await Promise.all([
    supabase
      ? supabase
          .from("live_servers")
          .select("*")
          .gte("last_heartbeat_at", cutoff)
          .order("player_count", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("live_players")
          .select("*")
          .order("role_level", { ascending: false })
          .order("username", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("staff_registry")
          .select("*")
          .gte("role_level", 1)
          .order("role_level", { ascending: false })
          .order("username", { ascending: true })
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("command_queue")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(25)
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("audit_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(40)
      : Promise.resolve({ data: [] }),
    supabase
      ? supabase
          .from("saweria_donations")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [] }),
    staff.roleLevel >= 2 && hasOpenCloudKey()
      ? getDataStoreEntry<unknown[]>("ClubAdmin_CustomMusic_v1", "Tracks_v1")
      : Promise.resolve({ ok: false, data: [] }),
    staff.roleLevel >= 2 && hasOpenCloudKey()
      ? getDataStoreEntry<unknown[]>("ClubAdmin_CustomDance_v1", "Items_v1")
      : Promise.resolve({ ok: false, data: [] }),
  ]);

  const servers = serversRes.data || [];
  const activeJobIds = new Set(servers.map((s) => s.job_id));
  const livePlayers = (playersRes.data || []).filter((p) => activeJobIds.has(p.job_id));

  return NextResponse.json({
    me: staff,
    systemStatus: {
      supabase: getSupabaseConfigStatus(),
      openCloudReady: hasOpenCloudKey(),
      oauthReady: Boolean(
        process.env.ROBLOX_OAUTH_CLIENT_ID && !process.env.ROBLOX_OAUTH_CLIENT_ID.includes("your_")
      ),
      activeServersCount: servers.length,
      onlinePlayersCount: livePlayers.length,
    },
    servers,
    livePlayers,
    staffList: staffRes.data || [],
    commands: commandsRes.data || [],
    auditLogs: auditsRes.data || [],
    saweriaDonations: donationsRes.data || [],
    customMusic: Array.isArray(customMusicRes.data) ? customMusicRes.data : [],
    customDances: Array.isArray(customDancesRes.data) ? customDancesRes.data : [],
  });
}
