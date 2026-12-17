import crypto from "crypto";
import { cookies } from "next/headers";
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

export async function createStaffSession(params: {
  userId: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  roleLevel: RoleLevel;
  roleName: string;
  isPermanent: boolean;
  userAgent?: string | null;
}): Promise<void> {
  const rawToken = generateRandomToken(32);
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  let sessionId = crypto.randomUUID();

  const supabase = getSupabaseAdmin();
  if (supabase) {
    await supabase.from("staff_registry").upsert(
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

    const { data: inserted } = await supabase
      .from("web_sessions")
      .insert({
        roblox_user_id: params.userId,
        token_hash: tokenHash,
        expires_at: expiresAt.toISOString(),
        user_agent: (params.userAgent || "").slice(0, 200),
      })
      .select("id")
      .single();

    if (inserted?.id) {
      sessionId = inserted.id;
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
    exp: expiresAt.getTime(),
  });

  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, cookieVal, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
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
    exp: number;
  }>(rawCookie);

  if (!decoded || !decoded.t || !decoded.uid || Date.now() > decoded.exp) {
    return null;
  }

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const tokenHash = sha256Hex(decoded.t);
    const { data: sess } = await supabase
      .from("web_sessions")
      .select("id, revoked, expires_at, roblox_user_id")
      .eq("token_hash", tokenHash)
      .maybeSingle();

    if (!sess || sess.revoked || new Date(sess.expires_at).getTime() <= Date.now()) {
      return null;
    }

    // Re-read authoritative role from staff_registry on every request (zero stale roles!)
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

  // Fallback when SUPABASE_SERVICE_ROLE_KEY is not configured yet (local UI preview)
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

export async function setOAuthStateCookie(state: string, verifier: string) {
  const store = await cookies();
  store.set(OAUTH_STATE_COOKIE, encodeSignedCookie({ s: state, v: verifier }), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });
}

export async function consumeOAuthStateCookie(): Promise<{
  state: string;
  verifier: string;
} | null> {
  const store = await cookies();
  const raw = store.get(OAUTH_STATE_COOKIE)?.value;
  store.delete(OAUTH_STATE_COOKIE);
  if (!raw) return null;
  const parsed = decodeSignedCookie<{ s: string; v: string }>(raw);
  if (!parsed?.s || !parsed?.v) return null;
  return { state: parsed.s, verifier: parsed.v };
}
