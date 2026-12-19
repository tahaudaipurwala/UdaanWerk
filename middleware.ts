import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/database.types";
import { checkRateLimit } from "@/lib/rate-limit";

const PROTECTED_PREFIXES = [
  "/dashboard",
  "/profile",
  "/generate",
  "/applications",
  "/settings",
  "/onboarding",
  "/onboard",
  "/org",
  "/watchlist",
  "/admin",
] as const;

export function getRateLimitForMutation(pathname: string): number | null {
  if (pathname.startsWith("/api/generate")) return 10;
  if (pathname.startsWith("/api/v1")) return 60;
  if (pathname.startsWith("/settings/developer") || pathname.startsWith("/settings/keys")) return 5;
  if (pathname.startsWith("/profile")) return 30;
  return null;
}

function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isMutating = ["POST", "PUT", "PATCH", "DELETE"].includes(request.method);
  const limit = isMutating ? getRateLimitForMutation(pathname) : null;
  if (limit !== null) {
    const clientIp = request.headers.get("x-forwarded-for") ?? "local";
    const rate = checkRateLimit(`mw:${clientIp}:${pathname}`, limit, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { error: `Rate limit exceeded (${limit}/min).` },
        { status: 429 }
      );
    }
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    if (isProtectedPath(request.nextUrl.pathname)) {
      const signInUrl = request.nextUrl.clone();
      signInUrl.pathname = "/sign-in";
      return NextResponse.redirect(signInUrl);
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request,
  });

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isProtectedPath(pathname)) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = "/sign-in";
    signInUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(signInUrl);
  }

  if (user && pathname.startsWith("/admin")) {
    const allowlist = (process.env.ADMIN_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    if (!user.email || !allowlist.includes(user.email.toLowerCase())) {
      const dash = request.nextUrl.clone();
      dash.pathname = "/dashboard";
      return NextResponse.redirect(dash);
    }
  }

  if (user && pathname === "/sign-in") {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    dashboardUrl.search = "";
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
