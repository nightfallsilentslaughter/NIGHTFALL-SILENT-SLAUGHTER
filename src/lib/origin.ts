import { NextRequest } from "next/server";

const ALLOWED_ORIGIN_HOSTS = new Set([
  "nss-web-control.vercel.app",
  "nightfallsilentslaughter.web.id",
  "www.nightfallsilentslaughter.web.id",
  "localhost:3000",
]);

/**
 * Resolve canonical public origin safely so both nss-web-control.vercel.app
 * and nightfallsilentslaughter.web.id work simultaneously with Roblox OAuth 2.0.
 */
export function resolveCanonicalOrigin(request: NextRequest): string {
  const fwdHost = (request.headers.get("x-forwarded-host") || request.nextUrl.host || "").toLowerCase();
  if (ALLOWED_ORIGIN_HOSTS.has(fwdHost)) {
    const proto = fwdHost.startsWith("localhost") ? "http" : "https";
    return `${proto}://${fwdHost}`;
  }
  const envUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl) {
    return envUrl.replace(/\/$/, "");
  }
  return `${request.nextUrl.protocol}//${request.nextUrl.host}`.replace(/\/$/, "");
}
