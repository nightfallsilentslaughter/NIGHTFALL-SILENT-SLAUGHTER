import { NextRequest, NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { verifyStaffRoleFromMap } from "@/lib/roblox-cloud";
import { consumeOAuthStateCookie, createStaffSession } from "@/lib/session";

interface RobloxTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

interface RobloxUserInfoResponse {
  sub: string;
  name?: string;
  nickname?: string;
  preferred_username?: string;
  picture?: string;
}

export async function GET(request: NextRequest) {
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    `${request.nextUrl.protocol}//${request.nextUrl.host}`;
  const base = appUrl.replace(/\/$/, "");

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const oauthErr = request.nextUrl.searchParams.get("error");

  if (oauthErr) {
    return NextResponse.redirect(`${base}/access-denied?reason=oauth_cancelled`);
  }
  if (!code || !state) {
    return NextResponse.redirect(`${base}/access-denied?reason=missing_code`);
  }

  const savedOAuth = await consumeOAuthStateCookie();
  if (!savedOAuth || savedOAuth.state !== state) {
    return NextResponse.redirect(`${base}/access-denied?reason=invalid_state`);
  }

  const clientId = process.env.ROBLOX_OAUTH_CLIENT_ID;
  const clientSecret = process.env.ROBLOX_OAUTH_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${base}/access-denied?reason=oauth_not_configured`);
  }

  const redirectUri = `${base}/api/auth/roblox/callback`;

  try {
    // 1. Exchange authorization code + PKCE verifier for access_token
    const tokenBody = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      code_verifier: savedOAuth.verifier,
      client_id: clientId,
      client_secret: clientSecret,
    });

    const tokenRes = await fetch("https://apis.roblox.com/oauth/v1/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: tokenBody.toString(),
      cache: "no-store",
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${base}/access-denied?reason=token_exchange_failed`);
    }

    const tokenData = (await tokenRes.json()) as RobloxTokenResponse;

    // 2. Fetch cryptographically verified Roblox UserId (sub), username, displayName, avatar
    const userRes = await fetch("https://apis.roblox.com/oauth/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      cache: "no-store",
    });

    if (!userRes.ok) {
      return NextResponse.redirect(`${base}/access-denied?reason=userinfo_failed`);
    }

    const profile = (await userRes.json()) as RobloxUserInfoResponse;
    const userId = Number(profile.sub);
    if (!Number.isFinite(userId) || userId <= 0) {
      return NextResponse.redirect(`${base}/access-denied?reason=invalid_user`);
    }

    const username = profile.preferred_username || profile.name || `User_${userId}`;
    const displayName = profile.nickname || profile.name || username;
    const avatarUrl = profile.picture || null;

    // 3. 3-Layer Role Gate: Developer (5), Founder (4), Moderator (3), Admin (2), Guard (1) ONLY!
    const verification = await verifyStaffRoleFromMap({
      userId,
      username,
      displayName,
      avatarUrl,
    });

    if (!verification.allowed || verification.roleLevel < 1) {
      await recordAuditLog({
        actorUserId: userId,
        actorUsername: username,
        actorRoleLevel: 0,
        action: "LOGIN_DENIED_NOT_STAFF",
        targetLabel: `@${username} (${userId})`,
        metadata: { source: verification.source },
        success: false,
      });

      const deniedUrl = new URL(`${base}/access-denied`);
      deniedUrl.searchParams.set("reason", "not_staff");
      deniedUrl.searchParams.set("username", username);
      deniedUrl.searchParams.set("userId", String(userId));
      return NextResponse.redirect(deniedUrl.toString());
    }

    // 4. Create Supabase-backed HttpOnly session & log login
    await createStaffSession({
      userId: verification.userId,
      username: verification.username,
      displayName: verification.displayName,
      avatarUrl: verification.avatarUrl,
      roleLevel: verification.roleLevel,
      roleName: verification.roleName,
      isPermanent: verification.isPermanent,
      userAgent: request.headers.get("user-agent"),
    });

    await recordAuditLog({
      actorUserId: verification.userId,
      actorUsername: verification.username,
      actorRoleLevel: verification.roleLevel,
      action: "STAFF_LOGIN_ROBLOX",
      targetLabel: `${verification.roleName} • @${verification.username}`,
      metadata: { verificationSource: verification.source },
      success: true,
    });

    return NextResponse.redirect(`${base}/dashboard`);
  } catch {
    return NextResponse.redirect(`${base}/access-denied?reason=oauth_exception`);
  }
}
