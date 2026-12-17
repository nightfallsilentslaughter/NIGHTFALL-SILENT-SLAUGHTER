import { NextResponse } from "next/server";
import { getAuthenticatedStaff } from "@/lib/session";

export async function GET() {
  const staff = await getAuthenticatedStaff();
  if (!staff) {
    return NextResponse.json({ authenticated: false, user: null }, { status: 200 });
  }
  return NextResponse.json({ authenticated: true, user: staff }, { status: 200 });
}
