import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const playerSchema = z.object({
  userId: z.number().int().positive(),
  username: z.string().max(64),
  displayName: z.string().max(64),
  roleLevel: z.number().int().min(0).max(5).default(0),
  roleName: z.string().max(32).default("Tamu"),
  vipTier: z.string().max(16).default("None"),
  warnCount: z.number().int().min(0).default(0),
  isJailed: z.boolean().default(false),
  isFrozen: z.boolean().default(false),
  isFlying: z.boolean().default(false),
  sizeScale: z.number().min(0.5).max(10).default(1),
});

const heartbeatSchema = z.object({
  jobId: z.string().min(1).max(128),
  placeId: z.number().int().nonnegative().default(97182179856110),
  universeId: z.number().int().nonnegative().default(10779327435),
  playerCount: z.number().int().min(0).default(0),
  maxPlayers: z.number().int().min(1).default(50),
  nowPlayingMusic: z.record(z.unknown()).optional().default({}),
  uptimeSeconds: z.number().int().min(0).default(0),
  closing: z.boolean().optional().default(false),
  players: z.array(playerSchema).default([]),
  leaderboards: z
    .object({
      topDonate: z.array(z.object({ userId: z.number(), username: z.string(), value: z.number() })).optional(),
      topLike: z.array(z.object({ userId: z.number(), username: z.string(), value: z.number() })).optional(),
    })
    .optional(),
});

function verifyBridgeSecret(request: NextRequest): boolean {
  const expected = process.env.NSS_BRIDGE_SECRET;
  if (!expected) return false;
  const auth = request.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  if (!verifyBridgeSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = heartbeatSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", issues: parsed.error.issues }, { status: 400 });
  }

  const body = parsed.data;
  const nowIso = new Date().toISOString();

  if (body.closing) {
    await supabase.from("live_servers").delete().eq("job_id", body.jobId);
    return NextResponse.json({ ok: true, closed: body.jobId });
  }

  // Upsert live server heartbeat
  await supabase.from("live_servers").upsert(
    {
      job_id: body.jobId,
      place_id: body.placeId || 97182179856110,
      universe_id: body.universeId || 10779327435,
      player_count: body.players.length,
      max_players: body.maxPlayers,
      now_playing_music: body.nowPlayingMusic,
      uptime_seconds: body.uptimeSeconds,
      last_heartbeat_at: nowIso,
    },
    { onConflict: "job_id" }
  );

  // Sync live players for this JobId
  await supabase.from("live_players").delete().eq("job_id", body.jobId);
  if (body.players.length > 0) {
    const rows = body.players.map((p) => ({
      id: `${body.jobId}:${p.userId}`,
      job_id: body.jobId,
      roblox_user_id: p.userId,
      username: p.username,
      display_name: p.displayName,
      role_level: p.roleLevel,
      role_name: p.roleName,
      vip_tier: p.vipTier,
      warn_count: p.warnCount,
      is_jailed: p.isJailed,
      is_frozen: p.isFrozen,
      is_flying: p.isFlying,
      size_scale: p.sizeScale,
      updated_at: nowIso,
    }));
    await supabase.from("live_players").upsert(rows, { onConflict: "id" });
  }

  // Update public leaderboard snapshots if included
  if (body.leaderboards?.topDonate) {
    await supabase.from("leaderboard_snapshots").upsert(
      {
        kind: "top_donate",
        entries: body.leaderboards.topDonate,
        updated_at: nowIso,
      },
      { onConflict: "kind" }
    );
  }
  if (body.leaderboards?.topLike) {
    await supabase.from("leaderboard_snapshots").upsert(
      {
        kind: "top_like",
        entries: body.leaderboards.topLike,
        updated_at: nowIso,
      },
      { onConflict: "kind" }
    );
  }

  // Prune stale servers (> 90 seconds without heartbeat)
  const cutoff = new Date(Date.now() - 90_000).toISOString();
  await supabase.from("live_servers").delete().lt("last_heartbeat_at", cutoff);

  return NextResponse.json({ ok: true, jobId: body.jobId, players: body.players.length });
}
