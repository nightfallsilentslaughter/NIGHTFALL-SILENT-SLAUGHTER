import { NextResponse } from "next/server";
import { getSupabasePublicRead } from "@/lib/supabase-admin";

export async function GET() {
  const supabase = getSupabasePublicRead();
  if (!supabase) {
    return NextResponse.json({
      onlinePlayers: 0,
      activeServers: 0,
      nowPlaying: null,
      topDonate: [],
      topLike: [],
      bridgeConnected: false,
    });
  }

  const cutoff = new Date(Date.now() - 90_000).toISOString();

  const [serversRes, lbRes] = await Promise.all([
    supabase
      .from("live_servers")
      .select("job_id, player_count, max_players, now_playing_music, last_heartbeat_at")
      .gte("last_heartbeat_at", cutoff)
      .order("player_count", { ascending: false }),
    supabase.from("leaderboard_snapshots").select("kind, entries, updated_at"),
  ]);

  const servers = serversRes.data || [];
  const onlinePlayers = servers.reduce((sum, s) => sum + (Number(s.player_count) || 0), 0);
  const topServer = servers[0];
  const nowPlaying =
    topServer && topServer.now_playing_music && Object.keys(topServer.now_playing_music).length > 0
      ? topServer.now_playing_music
      : null;

  const lbRows = lbRes.data || [];
  const topDonate = lbRows.find((r) => r.kind === "top_donate")?.entries || [];
  const topLike = lbRows.find((r) => r.kind === "top_like")?.entries || [];

  return NextResponse.json({
    onlinePlayers,
    activeServers: servers.length,
    nowPlaying,
    topDonate,
    topLike,
    bridgeConnected: servers.length > 0,
  });
}
