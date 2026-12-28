import { NextResponse, type NextRequest } from "next/server";
import { getMiddlewareUser } from "@/lib/supabase/middleware";
import { resolveUserRole } from "@/lib/supabase/get-profile-role";
import { getAppOrigin } from "@/lib/app-url";
import type { UserRole } from "@/types";

function redirectToPath(
  pathname: string,
  search = "",
  cookieSource?: NextResponse,
) {
  const url = new URL(`${pathname}${search}`, `${getAppOrigin()}/`);
  const response = NextResponse.redirect(url);
  // Keep refreshed Supabase session cookies on auth redirects.
  if (cookieSource) {
    cookieSource.cookies.getAll().forEach(({ name, value }) => {
      response.cookies.set(name, value);
    });
  }
  return response;
}

const PUBLIC_ROUTES = [
  "/",
  "/login",
  "/signup",
  "/verify-email",
  "/auth/callback",
  "/auth/signout",
  "/register/success",
  "/register/cancelled",
  "/register/invite",
  "/privacy",
  "/code-of-conduct",
  "/media-consent",
  "/demo",
];

/** Exact public paths that should not open all nested routes. */
const PUBLIC_EXACT_ROUTES = ["/register"];

const AUTH_ROUTES = ["/login", "/signup"];

function isPublicRoute(pathname: string): boolean {
  if (PUBLIC_EXACT_ROUTES.includes(pathname)) return true;
  return PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

function isAuthRoute(pathname: string): boolean {
  return AUTH_ROUTES.some((route) => pathname.startsWith(route));
}

function dashboardForRole(role: UserRole): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "sponsor") return "/dashboard/sponsor";
  return "/dashboard/delegate";
}

function getRequiredRole(pathname: string): UserRole | null {
  if (pathname.startsWith("/dashboard/admin")) return "admin";
  if (pathname.startsWith("/dashboard/sponsor")) return "sponsor";
  if (pathname.startsWith("/dashboard/delegate")) return "delegate";
  return null;
}

export async function middleware(request: NextRequest) {
  const { user, supabase, supabaseResponse } = await getMiddlewareUser(request);
  const pathname = request.nextUrl.pathname;

  let userRole: UserRole = "delegate";

  if (user) {
    const role = await resolveUserRole(supabase, user.id);
    if (role) {
      userRole = role;
    }
  }

  if (user && isAuthRoute(pathname)) {
    return redirectToPath(dashboardForRole(userRole), "", supabaseResponse);
  }

  if (!user && !isPublicRoute(pathname)) {
    const redirectTo = `${pathname}${request.nextUrl.search}`;
    return redirectToPath(
      "/login",
      `?redirect=${encodeURIComponent(redirectTo)}`,
      supabaseResponse,
    );
  }

  const requiredRole = getRequiredRole(pathname);

  if (user && requiredRole && userRole !== requiredRole) {
    const target = dashboardForRole(userRole);
    if (pathname !== target) {
      return redirectToPath(target, "", supabaseResponse);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api/stripe/webhook).*)",
  ],
};
