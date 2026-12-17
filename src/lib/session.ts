import crypto from "crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { getRoleMeta, isPermanentDeveloper, type RoleLevel } from "./nss-config";
import { getSupabaseAdmin } from "./supabase-admin";

export const SESSION_COOKIE_NAME = "nss_staff_session";
export const OAUTH_STATE_COOKIE = "nss_oauth_state";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

export interface StaffSessionUser {
  userId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  roleLevel: RoleLevel;
  roleName: string;
  isPermanent: boolean;
  sessionId: string;
}

function getSessionSecret(): string {
  return (
    process.env.NSS_SESSION_SECRET ||
    "dev_fallback_secret_change_in_vercel_production_env"
  );
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export function generateRandomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function generatePkceChallenge(verifier: string): string {
  return crypto.createHash("sha256").update(verifier).digest("base64url");
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
}

function encodeSignedCookie(data: Record<string, unknown>): string {
  const payloadB64 = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

function decodeSignedCookie<T>(raw: string): T | null {
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  const expected = signPayload(payloadB64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    return JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export interface CreatedSessionCookie {
  name: string;
  value: string;
  maxAge: number;
  dbPersisted: boolean;
}

/**
 * Create a staff session in Supabase and return the signed cookie value
 * so Route Handlers can attach it directly onto NextResponse.redirect().
 */
export async function createStaffSession(params: {
  userId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  roleLevel: RoleLevel;
  roleName: string;
  isPermanent: boolean;
  userAgent?: string | null;
}): Promise<CreatedSessionCookie> {
  const rawToken = generateRandomToken(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  let sessionId = crypto.randomUUID();
  let dbPersisted = false;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const { error: upsertErr } = await supabase.from("staff_registry").upsert(
        {
          roblox_user_id: params.userId,
          username: params.username,
          display_name: params.displayName,
          avatar_url: params.avatarUrl,
          role_level: params.roleLevel,
          role_name: params.roleName,
          vip_tier: "VVIP",
          is_permanent: params.isPermanent,
          synced_at: new Date().toISOString(),
        },
        { onConflict: "roblox_user_id" }
      );

      if (!upsertErr) {
        const { data: inserted, error: sessErr } = await supabase
          .from("web_sessions")
          .insert({
            roblox_user_id: params.userId,
            token_hash: tokenHash,
            expires_at: expiresAt.toISOString(),
            user_agent: (params.userAgent || "").slice(0, 200),
          })
          .select("id")
          .single();

        if (!sessErr && inserted?.id) {
          sessionId = inserted.id;
          dbPersisted = true;
        }
      }
    } catch {
      dbPersisted = false;
    }
  }

  const cookieVal = encodeSignedCookie({
    t: rawToken,
    sid: sessionId,
    uid: params.userId,
    u: params.username,
    dn: params.displayName,
    av: params.avatarUrl,
    lvl: params.roleLevel,
    db: dbPersisted,
    exp: expiresAt.getTime(),
  });

  // Also set via next/headers cookies() for non-redirect API callers
  try {
    const store = await cookies();
    store.set(SESSION_COOKIE_NAME, cookieVal, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
  } catch {
    // Route handlers using response.cookies.set will still attach it explicitly
  }

  return {
    name: SESSION_COOKIE_NAME,
    value: cookieVal,
    maxAge: SESSION_TTL_SECONDS,
    dbPersisted,
  };
}

export function attachSessionCookie(
  response: NextResponse,
  sessionCookie: CreatedSessionCookie,
  isHttps: boolean
) {
  response.cookies.set(sessionCookie.name, sessionCookie.value, {
    httpOnly: true,
    secure: isHttps,
    sameSite: "lax",
    path: "/",
    maxAge: sessionCookie.maxAge,
  });
}

export async function getAuthenticatedStaff(): Promise<StaffSessionUser | null> {
  const store = await cookies();
  const rawCookie = store.get(SESSION_COOKIE_NAME)?.value;
  if (!rawCookie) return null;

  const decoded = decodeSignedCookie<{
    t: string;
    sid: string;
    uid: number;
    u: string;
    dn: string;
    av: string | null;
    lvl: number;
    db?: boolean;
    exp: number;
  }>(rawCookie);

  if (!decoded || !decoded.t || !decoded.uid || Date.now() > decoded.exp) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  if (supabase && decoded.db !== false) {
    try {
      const tokenHash = sha256Hex(decoded.t);
      const { data: sess, error: sessErr } = await supabase
        .from("web_sessions")
        .select("id, revoked, expires_at, roblox_user_id")
        .eq("token_hash", tokenHash)
        .maybeSingle();

      if (!sessErr) {
        if (!sess || sess.revoked || new Date(sess.expires_at).getTime() <= Date.now()) {
          return null;
        }

        const { data: staff } = await supabase
          .from("staff_registry")
          .select("roblox_user_id, username, display_name, avatar_url, role_level, is_permanent")
          .eq("roblox_user_id", decoded.uid)
          .maybeSingle();

        const liveLevel = isPermanentDeveloper(decoded.uid)
          ? 5
          : Number(staff?.role_level ?? 0);

        if (liveLevel < 1) {
          return null;
        }

        const roleMeta = getRoleMeta(liveLevel);
        return {
          userId: decoded.uid,
          username: staff?.username || decoded.u,
          displayName: staff?.display_name || decoded.dn,
          avatarUrl: staff?.avatar_url || decoded.av,
          roleLevel: roleMeta.level,
          roleName: roleMeta.name,
          isPermanent: isPermanentDeveloper(decoded.uid) || Boolean(staff?.is_permanent),
          sessionId: sess.id,
        };
      }
    } catch {
      // Fall through to HMAC-verified payload on transient DB error
    }
  }

  // Fallback when DB persistence was unavailable — cookie itself is strictly HMAC-SHA256 signed
  const level = isPermanentDeveloper(decoded.uid) ? 5 : decoded.lvl;
  if (level < 1) return null;
  const roleMeta = getRoleMeta(level);
  return {
    userId: decoded.uid,
    username: decoded.u,
    displayName: decoded.dn,
    avatarUrl: decoded.av,
    roleLevel: roleMeta.level,
    roleName: roleMeta.name,
    isPermanent: isPermanentDeveloper(decoded.uid),
    sessionId: decoded.sid,
  };
}

export async function revokeCurrentSession(): Promise<void> {
  const store = await cookies();
  const rawCookie = store.get(SESSION_COOKIE_NAME)?.value;
  if (rawCookie) {
    const decoded = decodeSignedCookie<{ t: string }>(rawCookie);
    const supabase = getSupabaseAdmin();
    if (decoded?.t && supabase) {
      await supabase
        .from("web_sessions")
        .update({ revoked: true })
        .eq("token_hash", sha256Hex(decoded.t));
    }
  }
  store.delete(SESSION_COOKIE_NAME);
}

export function encodeOAuthStateCookieValue(params: {
  state: string;
  verifier: string;
  expectedUserId?: number | null;
}): string {
  return encodeSignedCookie({
    s: params.state,
    v: params.verifier,
    eu: params.expectedUserId || null,
  });
}

export function decodeOAuthStateCookieValue(raw: string | undefined): {
  state: string;
  verifier: string;
  expectedUserId: number | null;
} | null {
  if (!raw) return null;
  const parsed = decodeSignedCookie<{ s: string; v: string; eu?: number | null }>(raw);
  if (!parsed?.s || !parsed?.v) return null;
  return {
    state: parsed.s,
    verifier: parsed.v,
    expectedUserId: parsed.eu ? Number(parsed.eu) : null,
  };
}
