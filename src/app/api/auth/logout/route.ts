import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { getAuthenticatedStaff, revokeCurrentSession } from "@/lib/session";

export async function POST() {
  const staff = await getAuthenticatedStaff();
  if (staff) {
    await recordAuditLog({
      actorUserId: staff.userId,
      actorUsername: staff.username,
      actorRoleLevel: staff.roleLevel,
      action: "STAFF_LOGOUT",
      targetLabel: `@${staff.username}`,
      success: true,
    });
  }
  await revokeCurrentSession();
  return NextResponse.json({ ok: true });
}
