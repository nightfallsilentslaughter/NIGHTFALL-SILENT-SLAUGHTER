import React from "react";
import { BentoLanding } from "@/components/landing/BentoLanding";
import { getAuthenticatedStaff } from "@/lib/session";
import { getSupabasePublicRead } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

async function getInitialTelemetry() {
  const supabase = getSupabasePublicRead();
  if (!supabase) {
    return {
      onlinePlayers: 0,
      activeServers: 0,
      nowPlaying: null,
      topDonate: [],
      topLike: [],
      bridgeConnected: false,
    };
  }

  const cutoff = new Date(Date.now() - 90_000).toISOString();
  const [serversRes, lbRes] = await Promise.all([
    supabase
      .from("live_servers")
      .select("job_id, player_count, now_playing_music")
      .gte("last_heartbeat_at", cutoff)
      .order("player_count", { ascending: false }),
    supabase.from("leaderboard_snapshots").select("kind, entries"),
  ]);

  const servers = serversRes.data || [];
  const onlinePlayers = servers.reduce((s, r) => s + (Number(r.player_count) || 0), 0);
  const topServer = servers[0];
  const nowPlaying =
    topServer?.now_playing_music && Object.keys(topServer.now_playing_music).length > 0
      ? (topServer.now_playing_music as Record<string, unknown>)
      : null;

  const lbRows = lbRes.data || [];
  return {
    onlinePlayers,
    activeServers: servers.length,
    nowPlaying,
    topDonate: (lbRows.find((r) => r.kind === "top_donate")?.entries as Array<{ userId: number; username: string; value: number }>) || [],
    topLike: (lbRows.find((r) => r.kind === "top_like")?.entries as Array<{ userId: number; username: string; value: number }>) || [],
    bridgeConnected: servers.length > 0,
  };
}

export default async function HomePage() {
  const [staff, telemetry] = await Promise.all([
    getAuthenticatedStaff(),
    getInitialTelemetry(),
  ]);

  const allowLocalDev =
    process.env.NODE_ENV !== "production" &&
    process.env.ALLOW_LOCAL_DEV_LOGIN === "true";

  return (
    <BentoLanding
      initialUser={staff}
      initialTelemetry={telemetry}
      allowLocalDevLogin={allowLocalDev}
    />
  );
}
