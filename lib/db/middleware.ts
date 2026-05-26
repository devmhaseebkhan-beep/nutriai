import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, useFakeDb } from "@/lib/db/config";
import { verifySessionToken } from "@/lib/db/session";

export async function updateFakeSession(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const user = token ? await verifySessionToken(token) : null;

  const pathname = request.nextUrl.pathname;
  const isAuthRoute = pathname.startsWith("/auth");
  const isPublicApiRoute =
    pathname === "/api/health" ||
    pathname === "/api/auth/login" ||
    pathname === "/api/auth/signup" ||
    pathname.startsWith("/api/whatsapp/webhook") ||
    pathname.startsWith("/api/whatsapp/cron") ||
    pathname.startsWith("/api/notifications/cron");
  const isPublicAsset =
    pathname === "/manifest.webmanifest" ||
    pathname === "/sw.js" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml";
  const isPublicRoute =
    pathname === "/" || isAuthRoute || isPublicApiRoute || isPublicAsset;

  if (!user && !isPublicRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  if (user && isAuthRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    return NextResponse.redirect(url);
  }

  return NextResponse.next({ request });
}

export async function updateSession(request: NextRequest) {
  if (useFakeDb()) {
    return updateFakeSession(request);
  }

  const { updateSession: updateSupabaseSession } = await import(
    "@/lib/supabase/middleware"
  );
  return updateSupabaseSession(request);
}
