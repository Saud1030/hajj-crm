import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

import type { Role } from "./roles";
export type { Role };
export type SessionUser = { userId: string; companyId: string; role: Role; roles?: Role[]; name: string };

const COOKIE = "hajj_session";
const key = () => {
  const secret = process.env.SESSION_SECRET || (process.env.NODE_ENV === "production" ? "" : "dev-only-secret-change-me");
  if (!secret) throw new Error("SESSION_SECRET must be set in production");
  return new TextEncoder().encode(secret);
};

let override: SessionUser | null | undefined;
/** Tests: pass a user, null (logged out) or undefined (use real cookies). */
export function setSessionOverride(s: SessionUser | null | undefined) { override = s; }

export async function signSession(u: SessionUser) {
  return new SignJWT({ ...u }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("7d").sign(key());
}

export async function setSessionCookie(u: SessionUser) {
  (await cookies()).set(COOKIE, await signSession(u), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 7 });
}
export async function clearSessionCookie() { (await cookies()).delete(COOKIE); }

export async function getSession(): Promise<SessionUser | null> {
  if (override !== undefined) return override;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return { userId: payload.userId as string, companyId: payload.companyId as string, role: payload.role as Role, roles: Array.isArray(payload.roles) ? (payload.roles as Role[]) : undefined, name: payload.name as string };
  } catch { return null; }
}
