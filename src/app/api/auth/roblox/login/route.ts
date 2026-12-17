import { NextRequest, NextResponse } from "next/server";
import { resolveCanonicalOrigin } from "@/lib/origin";
import {
  OAUTH_STATE_COOKIE,
  encodeOAuthStateCookieValue,
  generatePkceChallenge,
  generateRandomToken,
} from "@/lib/session";

export async function GET(request: NextRequest) {
  const clientId = process.env.ROBLOX_OAUTH_CLIENT_ID;
  const appUrl = resolveCanonicalOrigin(request);

  if (!clientId || clientId.includes("your_")) {
    return NextResponse.redirect(
      new URL("/access-denied?reason=oauth_not_configured", appUrl)
    );
  }

  const expectedRaw = request.nextUrl.searchParams.get("expectedUserId");
  const expectedUserId =
    expectedRaw && /^\d+$/.test(expectedRaw) ? Number(expectedRaw) : null;

  const state = generateRandomToken(24);
  const codeVerifier = generateRandomToken(48);
  const codeChallenge = generatePkceChallenge(codeVerifier);

  const redirectUri = `${appUrl}/api/auth/roblox/callback`;
  const authUrl = new URL("https://apis.roblox.com/oauth/v1/authorize");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", "openid profile");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  const response = NextResponse.redirect(authUrl.toString());
  response.cookies.set(
    OAUTH_STATE_COOKIE,
    encodeOAuthStateCookieValue({ state, verifier: codeVerifier, expectedUserId }),
    {
      httpOnly: true,
      secure: appUrl.startsWith("https://"),
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    }
  );

  return response;
}
