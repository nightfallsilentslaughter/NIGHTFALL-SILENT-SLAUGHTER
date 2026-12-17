import { NextRequest, NextResponse } from "next/server";
import {
  generatePkceChallenge,
  generateRandomToken,
  setOAuthStateCookie,
} from "@/lib/session";

export async function GET(request: NextRequest) {
  const clientId = process.env.ROBLOX_OAUTH_CLIENT_ID;
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ||
    `${request.nextUrl.protocol}//${request.nextUrl.host}`;

  if (!clientId || clientId.includes("your_")) {
    return NextResponse.redirect(
      new URL("/access-denied?reason=oauth_not_configured", appUrl)
    );
  }

  const state = generateRandomToken(24);
  const codeVerifier = generateRandomToken(48);
  const codeChallenge = generatePkceChallenge(codeVerifier);

  await setOAuthStateCookie(state, codeVerifier);

  const redirectUri = `${appUrl.replace(/\/$/, "")}/api/auth/roblox/callback`;
  const authUrl = new URL("https://apis.roblox.com/oauth/v1/authorize");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("scope", "openid profile");
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("state", state);
  authUrl.searchParams.set("code_challenge", codeChallenge);
  authUrl.searchParams.set("code_challenge_method", "S256");

  return NextResponse.redirect(authUrl.toString());
}
