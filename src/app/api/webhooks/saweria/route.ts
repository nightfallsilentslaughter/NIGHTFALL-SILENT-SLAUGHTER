import { NextRequest, NextResponse } from "next/server";
import { NSS_EXPERIENCE } from "@/lib/nss-config";
import { publishMessagingTopic } from "@/lib/roblox-cloud";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

/**
 * Integrated Saweria Webhook -> Supabase History + Roblox Open Cloud MessagingService ("NSS_SaweriaDonate")
 * Compliant: Notification-only (RBX-MON-007/008), text filtered in Roblox (RBX-CHT-001)
 */
export async function POST(request: NextRequest) {
  const expectedToken = process.env.SAWERIA_SECRET_TOKEN;
  const queryToken = request.nextUrl.searchParams.get("token");

  if (expectedToken && queryToken !== expectedToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const payload = {
    donator_name: String(body.donator_name || body.donator || "Supporter").slice(0, 40),
    amount_raw: Math.max(0, Math.floor(Number(body.amount_raw || body.amount || 0))),
    message: String(body.message || "").slice(0, 100),
  };

  const pubRes = await publishMessagingTopic(NSS_EXPERIENCE.saweriaTopic, payload);

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("saweria_donations").insert({
      donator_name: payload.donator_name,
      amount_raw: payload.amount_raw,
      message: payload.message,
      forwarded_to_roblox: pubRes.ok,
    });
  }

  if (!pubRes.ok) {
    return NextResponse.json(
      { ok: false, error: pubRes.error || "Roblox MessagingService error", logged: Boolean(supabase) },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, forwarded: payload });
}

export async function GET() {
  return NextResponse.json({ ok: true, service: "NSS Saweria Webhook Relay (Vercel + Supabase)" });
}
