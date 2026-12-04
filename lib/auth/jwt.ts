import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@/models/User";

/**
 * JWT helpers. Edge-safe (used by middleware.ts), so this file must not import
 * Mongoose or any Node-only module.
 */
export const SESSION_COOKIE = "lucous_session";
const ISSUER = "lucous";
const AUDIENCE = "lucous-web";

export type SessionPayload = {
  sub: string; // user id
  role: Role;
  name: string;
  sv: number; // session version
  mcp: boolean; // must change password
};

function secretKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("JWT_SECRET must be set and at least 32 characters long");
  return new TextEncoder().encode(secret);
}

export function sessionMaxAgeSeconds() {
  const days = Number(process.env.SESSION_DAYS ?? 7);
  return Math.round((Number.isFinite(days) && days > 0 ? days : 7) * 24 * 60 * 60);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ role: payload.role, name: payload.name, sv: payload.sv, mcp: payload.mcp })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${sessionMaxAgeSeconds()}s`)
    .sign(secretKey());
}

export async function verifySession(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), {
      issuer: ISSUER,
      audience: AUDIENCE,
      algorithms: ["HS256"],
    });
    if (typeof payload.sub !== "string" || typeof payload.role !== "string") return null;
    return {
      sub: payload.sub,
      role: payload.role as Role,
      name: String(payload.name ?? ""),
      sv: Number(payload.sv ?? 0),
      mcp: Boolean(payload.mcp),
    };
  } catch {
    return null;
  }
}

export const ROLE_HOME: Record<Role, string> = {
  ADMIN: "/lms/admin",
  TEACHER: "/lms/teacher",
  STUDENT: "/lms/student",
  PARENT: "/lms/parent",
};
