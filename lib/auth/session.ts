import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { ApiError, Errors } from "@/lib/api";
import { User, type Role } from "@/models/User";
import { ROLE_HOME, SESSION_COOKIE, sessionMaxAgeSeconds, signSession, verifySession } from "@/lib/auth/jwt";

/** Public, client-safe shape of a signed-in user. Never includes the password hash. */
export type SessionUser = {
  id: string;
  role: Role;
  name: string;
  email: string | null;
  username: string | null;
  phone: string;
  learnerId: string | null;
  avatarUrl: string;
  mustChangePassword: boolean;
  sessionVersion: number;
  parentOf: string[];
  xp: number;
  level: number;
};

const PUBLIC_FIELDS =
  "role name email username phone learnerId avatarUrl mustChangePassword sessionVersion parentOf xp level isActive";

type LeanUser = {
  _id: { toString(): string };
  role: Role;
  name: string;
  email?: string | null;
  username?: string | null;
  phone?: string | null;
  learnerId?: string | null;
  avatarUrl?: string | null;
  mustChangePassword?: boolean;
  sessionVersion?: number;
  parentOf?: { toString(): string }[];
  xp?: number;
  level?: number;
  isActive?: boolean;
};

export function toSessionUser(u: LeanUser): SessionUser {
  return {
    id: u._id.toString(),
    role: u.role,
    name: u.name,
    email: u.email ?? null,
    username: u.username ?? null,
    phone: u.phone ?? "",
    learnerId: u.learnerId ?? null,
    avatarUrl: u.avatarUrl ?? "",
    mustChangePassword: Boolean(u.mustChangePassword),
    sessionVersion: u.sessionVersion ?? 0,
    parentOf: (u.parentOf ?? []).map((id) => id.toString()),
    xp: u.xp ?? 0,
    level: u.level ?? 1,
  };
}

/** Resolves a token to a live user: valid signature, active account, current session version. */
async function resolveUser(token: string | undefined): Promise<SessionUser | null> {
  const payload = await verifySession(token);
  if (!payload) return null;
  await connectDB();
  const user = await User.findById(payload.sub).select(PUBLIC_FIELDS).lean<LeanUser>();
  if (!user || user.isActive === false) return null;
  if ((user.sessionVersion ?? 0) !== payload.sv) return null;
  return toSessionUser(user);
}

type RequireOptions = {
  roles?: Role[];
  /** Allow access while the user still has to change their password. */
  allowPendingPasswordChange?: boolean;
};

/**
 * Server-side guard for Route Handlers. Re-checks the session against the
 * database on every call (deactivation and password resets take effect immediately).
 */
export async function requireUser(req: NextRequest, opts: RequireOptions = {}): Promise<SessionUser> {
  const user = await resolveUser(req.cookies.get(SESSION_COOKIE)?.value);
  if (!user) throw Errors.unauthorized();
  if (opts.roles && !opts.roles.includes(user.role)) throw Errors.forbidden();
  if (user.mustChangePassword && !opts.allowPendingPasswordChange) {
    throw new ApiError(403, "Please change your password to continue", "PASSWORD_CHANGE_REQUIRED");
  }
  return user;
}

export async function getOptionalUser(req: NextRequest): Promise<SessionUser | null> {
  return resolveUser(req.cookies.get(SESSION_COOKIE)?.value);
}

/**
 * For Server Components / layouts. Memoised per request with React cache(), so
 * a layout and its page share one database lookup instead of two.
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  return resolveUser(store.get(SESSION_COOKIE)?.value);
});

/** For Server Components: redirects to login / own dashboard when not allowed. */
export async function requirePageUser(roles?: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/lms/login");
  if (user.mustChangePassword) redirect("/lms/change-password");
  if (roles && !roles.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}

export async function setSessionCookie(res: NextResponse, user: SessionUser) {
  const token = await signSession({
    sub: user.id,
    role: user.role,
    name: user.name,
    sv: user.sessionVersion,
    mcp: user.mustChangePassword,
  });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessionMaxAgeSeconds(),
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
