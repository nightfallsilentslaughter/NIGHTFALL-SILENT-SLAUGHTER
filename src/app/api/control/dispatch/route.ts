import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import {
  NSS_EXPERIENCE,
  PERMISSIONS,
  isTargetImmune,
} from "@/lib/nss-config";
import {
  getDataStoreEntry,
  publishMessagingTopic,
  setRobloxUserBan,
  verifyStaffRoleFromMap,
} from "@/lib/roblox-cloud";
import { getAuthenticatedStaff } from "@/lib/session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const dispatchSchema = z.object({
  commandType: z.enum([
    "AnnounceGlobal",
    "WarnPlayer",
    "ToggleJail",
    "ToggleFreeze",
    "ToggleFly",
    "SetSize",
    "KickPlayer",
    "BanPlayer",
    "UnbanPlayer",
    "FakeDonate",
    "MusicSkip",
    "MusicReplay",
    "MusicPlayCustom",
    "SoftShutdown",
    "ReloadDirectory",
  ]),
  targetJobId: z.string().max(128).optional().nullable(),
  targetUserId: z.number().int().positive().optional().nullable(),
  targetLabel: z.string().max(120).optional().nullable(),
  payload: z.record(z.unknown()).optional().default({}),
});

const MIN_LEVEL_BY_CMD: Record<string, number> = {
  WarnPlayer: PERMISSIONS.WarnPlayer,
  AnnounceGlobal: PERMISSIONS.Broadcast,
  FakeDonate: PERMISSIONS.Broadcast,
  ToggleJail: PERMISSIONS.ModerateAdvanced,
  ToggleFreeze: PERMISSIONS.ModerateAdvanced,
  ToggleFly: PERMISSIONS.ModerateAdvanced,
  SetSize: PERMISSIONS.ModerateAdvanced,
  MusicSkip: PERMISSIONS.ManageCatalog,
  MusicReplay: PERMISSIONS.ManageCatalog,
  MusicPlayCustom: PERMISSIONS.ManageCatalog,
  ReloadDirectory: PERMISSIONS.ManageCatalog,
  KickPlayer: PERMISSIONS.KickBan,
  BanPlayer: PERMISSIONS.KickBan,
  UnbanPlayer: PERMISSIONS.KickBan,
  SoftShutdown: PERMISSIONS.SoftShutdown,
};

const TARGETED_MOD_CMDS = new Set([
  "WarnPlayer",
  "ToggleJail",
  "ToggleFreeze",
  "ToggleFly",
  "SetSize",
  "KickPlayer",
  "BanPlayer",
]);

export async function POST(request: NextRequest) {
  const staff = await getAuthenticatedStaff();
  if (!staff) {
    return NextResponse.json({ error: "Sesi Staff tidak valid atau telah berakhir." }, { status: 401 });
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Payload JSON tidak valid." }, { status: 400 });
  }

  const parsed = dispatchSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json({ error: "Format perintah tidak valid.", issues: parsed.error.issues }, { status: 400 });
  }

  const { commandType, targetJobId, targetUserId, targetLabel, payload } = parsed.data;
  const requiredLevel = MIN_LEVEL_BY_CMD[commandType] ?? 5;

  if (staff.roleLevel < requiredLevel) {
    await recordAuditLog({
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      action: `DENIED_${commandType}`,
      targetLabel: targetLabel || undefined,
      success: false,
    });
    return NextResponse.json(
      { error: `Izin ditolak. Perintah ${commandType} memerlukan minimal Role Level ${requiredLevel}.` },
      { status: 403 }
    );
  }

  // Enforce strict hierarchy immunity (Developer > Founder > Moderator > Admin > Guard)
  if (TARGETED_MOD_CMDS.has(commandType) && targetUserId) {
    const targetInfo = await verifyStaffRoleFromMap({
      userId: targetUserId,
      username: targetLabel || `User_${targetUserId}`,
      displayName: targetLabel || `User_${targetUserId}`,
    });
    if (isTargetImmune(staff.roleLevel, staff.userId, targetInfo.roleLevel, targetUserId)) {
      return NextResponse.json(
        { error: "Target kebal! Tidak dapat menindak Developer atau Staff setara/lebih tinggi." },
        { status: 403 }
      );
    }
  }

  const supabase = getSupabaseAdmin();
  let commandId = crypto.randomUUID();

  if (supabase) {
    const { data: qRow } = await supabase
      .from("command_queue")
      .insert({
        actor_user_id: staff.userId,
        actor_username: staff.username,
        actor_role_level: staff.roleLevel,
        command_type: commandType,
        target_job_id: targetJobId || null,
        target_user_id: targetUserId || null,
        target_label: targetLabel || null,
        payload,
        status: "pending",
      })
      .select("id")
      .single();

    if (qRow?.id) commandId = qRow.id;
  }

  // Special handling for Official Roblox Open Cloud Ban / Unban (User Restrictions v2)
  if (commandType === "BanPlayer" || commandType === "UnbanPlayer") {
    if (!targetUserId) {
      return NextResponse.json({ error: "Target UserId wajib diisi." }, { status: 400 });
    }
    const reason = String(payload.reason || "Pelanggaran peraturan Nightfall Silent Slaughter.");
    const durationHours = Number(payload.durationHours || 0);
    const banRes = await setRobloxUserBan({
      userId: targetUserId,
      active: commandType === "BanPlayer",
      displayReason: `[NSS Staff] ${reason}`,
      privateReason: `${commandType} by @${staff.username} (Lvl ${staff.roleLevel}): ${reason}`,
      durationSeconds: durationHours > 0 ? durationHours * 3600 : null,
      excludeAltAccounts: Boolean(payload.excludeAltAccounts),
    });

    if (supabase) {
      await supabase
        .from("command_queue")
        .update({
          status: banRes.ok ? "executed" : "failed",
          result_message: banRes.ok
            ? commandType === "BanPlayer"
              ? "Pemain berhasil di-Ban melalui Roblox User Restrictions API."
              : "Ban pemain berhasil dicabut."
            : banRes.error || "Gagal memanggil Roblox Ban API.",
          executed_at: new Date().toISOString(),
        })
        .eq("id", commandId);
    }

    await recordAuditLog({
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      action: commandType,
      targetLabel: targetLabel || String(targetUserId),
      metadata: { reason, durationHours, ok: banRes.ok, error: banRes.error },
      success: banRes.ok,
    });

    if (!banRes.ok) {
      return NextResponse.json({ ok: false, error: banRes.error, commandId }, { status: 502 });
    }
    return NextResponse.json({ ok: true, commandId, message: `${commandType} berhasil diterapkan di Roblox.` });
  }

  // For AnnounceGlobal, enrich payload with Staff's saved dnBgSheet (ClubTitles_v1) so offline announcements match 100% in-game UI
  let enrichedPayload: Record<string, unknown> = { ...payload };
  if (commandType === "AnnounceGlobal" && !enrichedPayload.dnBgSheet) {
    const titleDs = await getDataStoreEntry<{ dnBgSheet?: string }>(
      "ClubTitles_v1",
      `T_${staff.userId}`
    );
    if (titleDs.ok && titleDs.data && typeof titleDs.data.dnBgSheet === "string") {
      enrichedPayload = { ...enrichedPayload, dnBgSheet: titleDs.data.dnBgSheet };
    }
  }

  // Publish real-time control packet via Open Cloud MessagingService -> NSS_WebControl_v1
  const packet = {
    commandId,
    commandType,
    targetJobId: targetJobId || "",
    targetUserId: targetUserId || 0,
    actorUserId: staff.userId,
    actorUsername: staff.username,
    actorDisplayName: staff.displayName,
    actorRoleLevel: staff.roleLevel,
    payload: enrichedPayload,
  };

  const pubRes = await publishMessagingTopic(NSS_EXPERIENCE.controlTopic, packet);

  if (supabase) {
    await supabase
      .from("command_queue")
      .update({
        status: pubRes.ok ? "dispatched" : "failed",
        result_message: pubRes.ok
          ? "Terkirim ke Roblox Open Cloud MessagingService — menunggu ACK server."
          : pubRes.error || "Gagal publish MessagingService.",
      })
      .eq("id", commandId);
  }

  await recordAuditLog({
    actorUserId: staff.userId,
    actorUsername: staff.username,
    actorRoleLevel: staff.roleLevel,
    action: commandType,
    targetLabel: targetLabel || (targetUserId ? `User #${targetUserId}` : "All Servers"),
    metadata: { targetJobId, payload, ok: pubRes.ok, error: pubRes.error },
    success: pubRes.ok,
  });

  if (!pubRes.ok) {
    return NextResponse.json(
      {
        ok: false,
        commandId,
        error: pubRes.error || "Gagal mengirim perintah ke Roblox Open Cloud.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({
    ok: true,
    commandId,
    message: `Perintah ${commandType} terkirim real-time ke server NSS!`,
  });
}
