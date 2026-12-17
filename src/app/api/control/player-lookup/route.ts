import { NextRequest, NextResponse } from "next/server";
import { getRoleMeta, isPermanentDeveloper } from "@/lib/nss-config";
import {
  getDataStoreEntry,
  resolveRobloxUser,
  type StaffDirectoryEntry,
} from "@/lib/roblox-cloud";
import { getAuthenticatedStaff } from "@/lib/session";

export async function GET(request: NextRequest) {
  const staff = await getAuthenticatedStaff();
  if (!staff) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const query = request.nextUrl.searchParams.get("q") || "";
  if (!query.trim()) {
    return NextResponse.json({ error: "Masukkan Username atau UserId Roblox." }, { status: 400 });
  }

  const user = await resolveRobloxUser(query);
  if (!user) {
    return NextResponse.json({ found: false, message: "Pengguna Roblox tidak ditemukan." }, { status: 404 });
  }

  const [staffDs, vipDs, animDs] = await Promise.all([
    getDataStoreEntry<Record<string, StaffDirectoryEntry>>("ClubAdmin_Staff_v1", "StaffDirectory_v1"),
    getDataStoreEntry<Record<string, string>>("ClubAdmin_VIP_v1", "VIPDirectory_v1"),
    getDataStoreEntry<Record<string, boolean> | string[]>(
      "ClubTitles_OwnedAnim_v1",
      `u_${user.userId}`
    ),
  ]);

  let level = 0;
  if (isPermanentDeveloper(user.userId)) {
    level = 5;
  } else if (staffDs.ok && staffDs.data) {
    const rec = staffDs.data[String(user.userId)];
    if (rec && typeof rec.level === "number") {
      level = Math.min(4, Math.max(0, Math.floor(rec.level)));
    }
  }

  const rawVip = vipDs.ok && vipDs.data ? vipDs.data[String(user.userId)] : undefined;
  const vipTier = level >= 1 ? "VVIP" : rawVip === "VIP" || rawVip === "VVIP" ? rawVip : "None";

  let ownedAnimTitles: string[] = [];
  if (animDs.ok && animDs.data) {
    if (Array.isArray(animDs.data)) {
      ownedAnimTitles = animDs.data.map(String);
    } else if (typeof animDs.data === "object") {
      ownedAnimTitles = Object.entries(animDs.data)
        .filter(([, v]) => Boolean(v))
        .map(([k]) => k);
    }
  }

  const roleMeta = getRoleMeta(level);
  return NextResponse.json({
    found: true,
    userId: user.userId,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    roleLevel: roleMeta.level,
    roleName: roleMeta.name,
    isPermanent: isPermanentDeveloper(user.userId),
    vipTier,
    ownedAnimTitles,
    openCloudSynced: staffDs.ok,
  });
}
