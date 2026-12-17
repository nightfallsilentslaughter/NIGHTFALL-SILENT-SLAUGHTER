import { NextRequest, NextResponse } from "next/server";
import { createStaffSession } from "@/lib/session";

/**
 * Localhost-only preview sign-in (strictly disabled in production builds)
 */
export async function POST(request: NextRequest) {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.ALLOW_LOCAL_DEV_LOGIN !== "true"
  ) {
    return NextResponse.json({ error: "Not available in production." }, { status: 404 });
  }

  await createStaffSession({
    userId: 9143744847,
    username: "HAAZZZ14",
    displayName: "HAAZZZ14",
    avatarUrl: null,
    roleLevel: 5,
    roleName: "Developer",
    isPermanent: true,
    userAgent: request.headers.get("user-agent"),
  });

  return NextResponse.json({ ok: true });
}
