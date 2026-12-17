import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getRoleMeta } from "@/lib/nss-config";
import { resolveRobloxUser, verifyStaffRoleFromMap } from "@/lib/roblox-cloud";

const preverifySchema = z.object({
  query: z.string().trim().min(2, "Masukkan minimal 2 karakter Username atau UserId.").max(64),
});

/**
 * Step 1 of 2-Step Professional Staff Login:
 * Verify Roblox username / UserId against live NSS map Staff registry
 * (PermanentDevelopers + Open Cloud ClubAdmin_Staff_v1 + Supabase mirror)
 * BEFORE showing the official Roblox OAuth 2.0 login button.
 */
export async function POST(request: NextRequest) {
  let bodyJson: unknown;
  try {
    bodyJson = await request.json();
  } catch {
    return NextResponse.json({ error: "Format permintaan tidak valid." }, { status: 400 });
  }

  const parsed = preverifySchema.safeParse(bodyJson);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Username Roblox tidak valid." },
      { status: 400 }
    );
  }

  const resolved = await resolveRobloxUser(parsed.data.query);
  if (!resolved) {
    return NextResponse.json(
      {
        verified: false,
        found: false,
        message: "Akun Roblox tidak ditemukan. Periksa kembali Username atau UserId Anda.",
      },
      { status: 404 }
    );
  }

  const check = await verifyStaffRoleFromMap({
    userId: resolved.userId,
    username: resolved.username,
    displayName: resolved.displayName,
    avatarUrl: resolved.avatarUrl,
  });

  if (!check.allowed || check.roleLevel < 1) {
    return NextResponse.json(
      {
        verified: false,
        found: true,
        user: {
          userId: resolved.userId,
          username: resolved.username,
          displayName: resolved.displayName,
          avatarUrl: resolved.avatarUrl,
          roleLevel: 0,
          roleName: "Tamu",
        },
        message: `Akun @${resolved.username} tidak terdaftar sebagai Staff aktif di map Nightfall Silent Slaughter (hanya Developer, Founder, Moderator, Admin, dan Guard).`,
      },
      { status: 200 }
    );
  }

  const roleMeta = getRoleMeta(check.roleLevel);
  return NextResponse.json(
    {
      verified: true,
      found: true,
      source: check.source,
      user: {
        userId: check.userId,
        username: check.username,
        displayName: check.displayName,
        avatarUrl: check.avatarUrl,
        roleLevel: roleMeta.level,
        roleName: roleMeta.name,
        roleColor: roleMeta.color,
        isPermanent: check.isPermanent,
      },
      message: `Terverifikasi sebagai ${roleMeta.name} (Level ${roleMeta.level}) di map NSS! Lanjutkan autentikasi resmi via Roblox OAuth 2.0.`,
    },
    { status: 200 }
  );
}
