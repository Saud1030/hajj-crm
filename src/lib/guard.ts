import { getSession, type Role, type SessionUser } from "./session";
import { canAccess, type Mode, type Module } from "./roles";

export class Forbidden extends Error { constructor(m = "غير مصرح لك بهذا الإجراء") { super(m); } }
export class Unauthenticated extends Error { constructor() { super("سجّل الدخول أولاً"); } }

/** Throws unless the current session has one of the roles. Server-side authority. */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const s = await getSession();
  if (!s) throw new Unauthenticated();
  if (roles.length && !roles.includes(s.role)) throw new Forbidden();
  return s;
}

/** Module-level check: `r` = may view, `w` = may change. Staff roles only (never `field`). */
export async function requireAccess(module: Module, mode: Mode): Promise<SessionUser> {
  const s = await getSession();
  if (!s) throw new Unauthenticated();
  if (!canAccess(s.role, module, mode)) throw new Forbidden();
  return s;
}
