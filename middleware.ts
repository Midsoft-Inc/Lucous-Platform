import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME, SESSION_COOKIE, verifySession } from "@/lib/auth/jwt";
import type { Role } from "@/models/User";

/**
 * First line of defence: verifies the JWT signature and routes users by role.
 * Every API route re-checks the session against the database (lib/auth/session.ts),
 * so deactivated users or rotated sessions are rejected there even if the JWT is valid.
 */
const ROLE_SEGMENTS: Record<string, Role> = {
  admin: "ADMIN",
  teacher: "TEACHER",
  student: "STUDENT",
  parent: "PARENT",
};

const PUBLIC_LMS_PATHS = ["/lms/login", "/lms/forgot-password", "/lms/parent-signup", "/lms/console/login"];

function apiError(status: number, message: string, code: string) {
  return NextResponse.json({ success: false, data: null, error: { message, code } }, { status });
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  // ── Role-scoped APIs: /api/{role}/... ────────────────────────────────
  if (pathname.startsWith("/api/")) {
    const segment = pathname.split("/")[2] ?? "";
    const requiredRole = ROLE_SEGMENTS[segment];
    if (!requiredRole) return NextResponse.next();
    if (!session) return apiError(401, "Please sign in to continue", "UNAUTHORIZED");
    // Admins may call any role-scoped API (they have full CRUD).
    if (session.role !== requiredRole && session.role !== "ADMIN") {
      return apiError(403, "You do not have access to this resource", "FORBIDDEN");
    }
    return NextResponse.next();
  }

  // ── LMS pages ────────────────────────────────────────────────────────
  if (PUBLIC_LMS_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (session && !session.mcp) return NextResponse.redirect(new URL(ROLE_HOME[session.role], req.url));
    return NextResponse.next();
  }

  if (!session) {
    // The admin area signs in through the console (ADMIN_USERNAME / ADMIN_PASS).
    if (pathname === "/lms/console" || pathname.startsWith("/lms/admin")) {
      return NextResponse.redirect(new URL("/lms/console/login", req.url));
    }
    const login = new URL("/lms/login", req.url);
    if (pathname !== "/lms") login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  if (pathname === "/lms/change-password") return NextResponse.next();

  if (session.mcp) return NextResponse.redirect(new URL("/lms/change-password", req.url));

  if (pathname === "/lms" || pathname === "/lms/") {
    return NextResponse.redirect(new URL(ROLE_HOME[session.role], req.url));
  }

  const segment = pathname.split("/")[2] ?? "";
  const requiredRole = ROLE_SEGMENTS[segment];
  if (requiredRole && requiredRole !== session.role) {
    return NextResponse.redirect(new URL(ROLE_HOME[session.role], req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/lms", "/lms/:path*", "/api/admin/:path*", "/api/teacher/:path*", "/api/student/:path*", "/api/parent/:path*"],
};
