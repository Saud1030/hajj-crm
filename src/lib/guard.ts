import { getSession, type Role, type SessionUser } from "./session";

export class Forbidden extends Error { constructor(m = "غير مصرح لك بهذا الإجراء") { super(m); } }
export class Unauthenticated extends Error { constructor() { super("سجّل الدخول أولاً"); } }

/** Throws unless the current session has one of the roles. Server-side authority. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const s = await getSession();
  if (!s) throw new Unauthenticated();
  if (roles.length && !roles.includes(s.role)) throw new Forbidden();
  return s;
}
