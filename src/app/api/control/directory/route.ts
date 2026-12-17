import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import {
  ANIM_TITLES,
  MUSIC_COLLECTIONS,
  NSS_EXPERIENCE,
  PERMISSIONS,
  getRoleMeta,
  isPermanentDeveloper,
} from "@/lib/nss-config";
import {
  getDataStoreEntry,
  publishMessagingTopic,
  setDataStoreEntry,
  type StaffDirectoryEntry,
} from "@/lib/roblox-cloud";
import { getAuthenticatedStaff } from "@/lib/session";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const directoryActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("SetStaffRole"),
    userId: z.number().int().positive(),
    username: z.string().min(1).max(64),
    displayName: z.string().max(64).optional(),
    avatarUrl: z.string().nullable().optional(),
    level: z.number().int().min(0).max(4),
  }),
  z.object({
    action: z.literal("SetVIPTier"),
    userId: z.number().int().positive(),
    username: z.string().min(1).max(64),
    tier: z.enum(["None", "VIP", "VVIP"]),
  }),
  z.object({
    action: z.literal("SetAnimTitles"),
    userId: z.number().int().positive(),
    username: z.string().min(1).max(64),
    mode: z.enum(["grant", "revoke"]),
    animIds: z.array(z.string()).min(1),
  }),
  z.object({
    action: z.literal("AddCustomMusic"),
    title: z.string().min(2).max(48),
    artist: z.string().max(36).optional(),
    audioId: z.string().min(1),
    collectionId: z.string().default("col_club"),
  }),
  z.object({
    action: z.literal("RemoveCustomMusic"),
    id: z.string().min(1),
  }),
  z.object({
    action: z.literal("AddCustomDance"),
    name: z.string().min(2).max(36),
    category: z.enum(["Dance", "Emote"]).default("Dance"),
    r15Id: z.string().min(1),
    r6Id: z.string().optional(),
    looped: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("RemoveCustomDance"),
    id: z.string().min(1),
  }),
]);

function extractDigits(raw: string): string | null {
  const m = raw.match(/\d+/);
  return m ? m[0] : null;
}

export async function POST(request: NextRequest) {
  const staff = await getAuthenticatedStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = directoryActionSchema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload tidak valid.", issues: parsed.error.issues }, { status: 400 });
  }

  const body = parsed.data;
  const supabase = getSupabaseAdmin();

  if (body.action === "SetStaffRole") {
    if (staff.roleLevel < PERMISSIONS.ManageStaff) {
      return NextResponse.json({ error: "Minimal Admin untuk mengelola Staff." }, { status: 403 });
    }
    if (isPermanentDeveloper(body.userId)) {
      return NextResponse.json({ error: "Akun Developer bersifat permanen & kebal." }, { status: 403 });
    }
    if (body.level >= staff.roleLevel) {
      return NextResponse.json(
        { error: "Tidak dapat menetapkan jabatan setara atau lebih tinggi dari level Anda." },
        { status: 403 }
      );
    }

    const dsRes = await getDataStoreEntry<Record<string, StaffDirectoryEntry>>(
      "ClubAdmin_Staff_v1",
      "StaffDirectory_v1"
    );
    const directory: Record<string, StaffDirectoryEntry> =
      dsRes.ok && dsRes.data ? { ...dsRes.data } : {};

    const existingTargetLevel = directory[String(body.userId)]?.level ?? 0;
    if (existingTargetLevel >= staff.roleLevel) {
      return NextResponse.json(
        { error: "Tidak dapat mengubah Staff dengan level setara/lebih tinggi." },
        { status: 403 }
      );
    }

    if (body.level === 0) {
      delete directory[String(body.userId)];
    } else {
      directory[String(body.userId)] = {
        userId: body.userId,
        username: body.username,
        level: body.level,
      };
    }

    const saveDs = await setDataStoreEntry("ClubAdmin_Staff_v1", "StaffDirectory_v1", directory);
    if (!saveDs.ok) {
      return NextResponse.json({ error: saveDs.error || "Gagal menyimpan ke Roblox DataStore." }, { status: 502 });
    }

    // Auto-grant VVIP when adding Staff (matching ClubAdminServer)
    if (body.level >= 1) {
      const vipDs = await getDataStoreEntry<Record<string, string>>("ClubAdmin_VIP_v1", "VIPDirectory_v1");
      const vipMap = vipDs.ok && vipDs.data ? { ...vipDs.data } : {};
      vipMap[String(body.userId)] = "VVIP";
      await Promise.all([
        setDataStoreEntry("ClubAdmin_VIP_v1", "VIPDirectory_v1", vipMap),
        setDataStoreEntry("ClubShop_VVIP_v1", `u_${body.userId}`, true),
      ]);
    }

    // Sync Supabase staff_registry + revoke sessions if demoted to Tamu (0)
    if (supabase) {
      const roleMeta = getRoleMeta(body.level);
      if (body.level === 0) {
        await supabase
          .from("staff_registry")
          .update({ role_level: 0, role_name: "Tamu", synced_at: new Date().toISOString() })
          .eq("roblox_user_id", body.userId);
        await supabase
          .from("web_sessions")
          .update({ revoked: true })
          .eq("roblox_user_id", body.userId);
      } else {
        await supabase.from("staff_registry").upsert(
          {
            roblox_user_id: body.userId,
            username: body.username,
            display_name: body.displayName || body.username,
            avatar_url: body.avatarUrl || null,
            role_level: roleMeta.level,
            role_name: roleMeta.name,
            vip_tier: "VVIP",
            is_permanent: false,
            synced_at: new Date().toISOString(),
          },
          { onConflict: "roblox_user_id" }
        );
      }
    }

    // Broadcast ReloadDirectory + Leaderboard Staff Purge to all live servers
    await publishMessagingTopic(NSS_EXPERIENCE.controlTopic, {
      commandId: crypto.randomUUID(),
      commandType: "ReloadDirectory",
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      payload: { purgeStaffUserId: body.level >= 1 ? body.userId : null },
    });

    await recordAuditLog({
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      action: "SET_STAFF_ROLE",
      targetLabel: `@${body.username} -> ${getRoleMeta(body.level).name}`,
      metadata: { userId: body.userId, newLevel: body.level },
    });

    return NextResponse.json({
      ok: true,
      message:
        body.level === 0
          ? `Jabatan Staff @${body.username} dicabut & sesi webnya langsung dinonaktifkan.`
          : `@${body.username} ditetapkan sebagai ${getRoleMeta(body.level).name} (+ VVIP & auto-purge leaderboard).`,
    });
  }

  if (body.action === "SetVIPTier") {
    const staffDs = await getDataStoreEntry<Record<string, StaffDirectoryEntry>>(
      "ClubAdmin_Staff_v1",
      "StaffDirectory_v1"
    );
    const targetLvl = isPermanentDeveloper(body.userId)
      ? 5
      : staffDs.data?.[String(body.userId)]?.level ?? 0;

    if (body.tier !== "VVIP" && body.userId !== staff.userId && targetLvl >= staff.roleLevel) {
      return NextResponse.json(
        { error: "Tidak dapat menurunkan VIP/VVIP Staff setara atau lebih tinggi." },
        { status: 403 }
      );
    }

    const vipDs = await getDataStoreEntry<Record<string, string>>("ClubAdmin_VIP_v1", "VIPDirectory_v1");
    const vipMap = vipDs.ok && vipDs.data ? { ...vipDs.data } : {};
    if (body.tier === "None") {
      delete vipMap[String(body.userId)];
    } else {
      vipMap[String(body.userId)] = body.tier;
    }

    const saveRes = await setDataStoreEntry("ClubAdmin_VIP_v1", "VIPDirectory_v1", vipMap);
    if (!saveRes.ok) {
      return NextResponse.json({ error: saveRes.error || "Gagal update VIP DataStore." }, { status: 502 });
    }
    if (body.tier === "VVIP") {
      await setDataStoreEntry("ClubShop_VVIP_v1", `u_${body.userId}`, true);
    }

    await publishMessagingTopic(NSS_EXPERIENCE.controlTopic, {
      commandId: crypto.randomUUID(),
      commandType: "ReloadDirectory",
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      payload: {},
    });

    await recordAuditLog({
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      action: "SET_VIP_TIER",
      targetLabel: `@${body.username} -> ${body.tier}`,
      metadata: { userId: body.userId, tier: body.tier },
    });

    return NextResponse.json({ ok: true, message: `Membership @${body.username} diubah menjadi ${body.tier}.` });
  }

  if (body.action === "SetAnimTitles") {
    const validAllIds: string[] = ANIM_TITLES.map((a) => a.id);
    const selectedIds = body.animIds.includes("ALL")
      ? validAllIds
      : body.animIds.filter((id) => validAllIds.includes(id));

    if (selectedIds.length === 0) {
      return NextResponse.json({ error: "Pilih minimal 1 Animasi Title valid." }, { status: 400 });
    }

    const animDs = await getDataStoreEntry<Record<string, boolean> | string[]>(
      "ClubTitles_OwnedAnim_v1",
      `u_${body.userId}`
    );

    const ownedSet = new Set<string>();
    if (animDs.ok && animDs.data) {
      if (Array.isArray(animDs.data)) {
        animDs.data.forEach((k) => ownedSet.add(String(k)));
      } else if (typeof animDs.data === "object") {
        Object.entries(animDs.data).forEach(([k, v]) => {
          if (v) ownedSet.add(k);
        });
      }
    }

    if (body.mode === "grant") {
      selectedIds.forEach((id) => ownedSet.add(id));
    } else {
      selectedIds.forEach((id) => ownedSet.delete(id));
    }

    const nextObj: Record<string, boolean> = {};
    ownedSet.forEach((id) => {
      nextObj[id] = true;
    });

    const saveRes = await setDataStoreEntry("ClubTitles_OwnedAnim_v1", `u_${body.userId}`, nextObj);
    if (!saveRes.ok) {
      return NextResponse.json({ error: saveRes.error || "Gagal menyimpan Animasi Title." }, { status: 502 });
    }

    await recordAuditLog({
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      action: body.mode === "grant" ? "GRANT_ANIM_TITLE" : "REVOKE_ANIM_TITLE",
      targetLabel: `@${body.username} (${selectedIds.length} anim)`,
      metadata: { userId: body.userId, selectedIds },
    });

    return NextResponse.json({
      ok: true,
      message: `${body.mode === "grant" ? "Berhasil memberikan" : "Berhasil mencabut"} ${selectedIds.length} Animasi Title untuk @${body.username}.`,
    });
  }

  if (body.action === "AddCustomMusic" || body.action === "RemoveCustomMusic") {
    if (staff.roleLevel < PERMISSIONS.ManageCatalog) {
      return NextResponse.json({ error: "Minimal Admin untuk mengelola Katalog Musik." }, { status: 403 });
    }
    const musicDs = await getDataStoreEntry<Array<Record<string, unknown>>>(
      "ClubAdmin_CustomMusic_v1",
      "Tracks_v1"
    );
    const list = musicDs.ok && Array.isArray(musicDs.data) ? [...musicDs.data] : [];

    if (body.action === "AddCustomMusic") {
      const digits = extractDigits(body.audioId);
      if (!digits) {
        return NextResponse.json({ error: "Audio Asset ID tidak valid." }, { status: 400 });
      }
      const soundId = `rbxassetid://${digits}`;
      if (list.some((t) => t.soundId === soundId)) {
        return NextResponse.json({ error: "Audio ID tersebut sudah ada di katalog." }, { status: 409 });
      }
      const col = MUSIC_COLLECTIONS.find((c) => c.id === body.collectionId) || MUSIC_COLLECTIONS[0];
      list.unshift({
        id: `cm_${digits}_${Math.floor(Date.now() / 1000)}`,
        title: body.title.trim(),
        artist: (body.artist || staff.username).trim(),
        soundId,
        collectionId: col.id,
        collectionName: col.name,
        defaultDuration: 180,
        accent: [...col.accent],
        addedBy: staff.username,
        isCustom: true,
      });
    } else {
      const idx = list.findIndex((t) => t.id === body.id);
      if (idx >= 0) list.splice(idx, 1);
    }

    const saveRes = await setDataStoreEntry("ClubAdmin_CustomMusic_v1", "Tracks_v1", list);
    if (!saveRes.ok) {
      return NextResponse.json({ error: saveRes.error || "Gagal update katalog musik." }, { status: 502 });
    }

    await publishMessagingTopic(NSS_EXPERIENCE.controlTopic, {
      commandId: crypto.randomUUID(),
      commandType: "ReloadDirectory",
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      payload: {},
    });

    await recordAuditLog({
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      action: body.action.toUpperCase(),
      targetLabel: body.action === "AddCustomMusic" ? body.title : body.id,
    });

    return NextResponse.json({ ok: true, message: "Katalog Musik diperbarui & disiarkan real-time!" });
  }

  if (body.action === "AddCustomDance" || body.action === "RemoveCustomDance") {
    if (staff.roleLevel < PERMISSIONS.ManageCatalog) {
      return NextResponse.json({ error: "Minimal Admin untuk mengelola Katalog Dance." }, { status: 403 });
    }
    const danceDs = await getDataStoreEntry<Array<Record<string, unknown>>>(
      "ClubAdmin_CustomDance_v1",
      "Items_v1"
    );
    const list = danceDs.ok && Array.isArray(danceDs.data) ? [...danceDs.data] : [];

    if (body.action === "AddCustomDance") {
      const r15 = extractDigits(body.r15Id);
      if (!r15) {
        return NextResponse.json({ error: "Animation ID R15 tidak valid." }, { status: 400 });
      }
      const r6 = (body.r6Id && extractDigits(body.r6Id)) || r15;
      list.unshift({
        id: `cd_${r15}_${Math.floor(Date.now() / 1000)}`,
        name: body.name.trim(),
        category: body.category,
        r15: `rbxassetid://${r15}`,
        r6: `rbxassetid://${r6}`,
        looped: body.looped,
        addedBy: staff.username,
        isCustom: true,
      });
    } else {
      const idx = list.findIndex((d) => d.id === body.id);
      if (idx >= 0) list.splice(idx, 1);
    }

    const saveRes = await setDataStoreEntry("ClubAdmin_CustomDance_v1", "Items_v1", list);
    if (!saveRes.ok) {
      return NextResponse.json({ error: saveRes.error || "Gagal update katalog dance." }, { status: 502 });
    }

    await publishMessagingTopic(NSS_EXPERIENCE.controlTopic, {
      commandId: crypto.randomUUID(),
      commandType: "ReloadDirectory",
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      payload: {},
    });

    await recordAuditLog({
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      action: body.action.toUpperCase(),
      targetLabel: body.action === "AddCustomDance" ? body.name : body.id,
    });

    return NextResponse.json({ ok: true, message: "Katalog Dance/Emote diperbarui & disiarkan real-time!" });
  }

  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}
