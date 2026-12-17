import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const ackSchema = z.object({
  commandId: z.string().uuid(),
  jobId: z.string().max(128).optional(),
  status: z.enum(["executed", "failed"]),
  resultMessage: z.string().max(400).optional().default(""),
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

  const parsed = ackSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid ACK payload" }, { status: 400 });
  }

  await supabase
    .from("command_queue")
    .update({
      status: parsed.data.status,
      result_message: parsed.data.resultMessage,
      executed_at: new Date().toISOString(),
    })
    .eq("id", parsed.data.commandId);

  return NextResponse.json({ ok: true });
}
