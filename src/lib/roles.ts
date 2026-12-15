/** All account roles, what each may touch, and Arabic labels. `field` accounts only use the /me page. */
export const ROLES = ["admin", "data_entry", "supervisor", "monitor", "finance", "hr", "recruiter", "operations", "field"] as const;
export type Role = (typeof ROLES)[number];
export type Mode = "r" | "w";

export const MODULES = ["dashboard", "recruitment", "hr", "attendance", "violations", "finance", "uniforms", "residencies", "tasks", "messages", "operations", "settings"] as const;
export type Module = (typeof MODULES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  admin: "مدير", data_entry: "مدخل بيانات", supervisor: "مشرف", monitor: "مراقب (عرض فقط)", finance: "مالي",
  hr: "موارد بشرية", recruiter: "مسؤول توظيف", operations: "عمليات", field: "ميداني (موظف/مرشد)",
};
export const ROLE_HINT: Record<Role, string> = {
  admin: "كل الصلاحيات وإدارة المستخدمين",
  data_entry: "إدخال وتعديل كل الأقسام عدا المستخدمين",
  supervisor: "تعديل كل الأقسام ماعدا المالية والمستخدمين، وعرض المالية",
  monitor: "يشوف كل شيء بدون أي تعديل",
  finance: "المصروفات والمالية، وعرض بقية الأقسام الأساسية",
  hr: "التوظيف والموظفين والحضور والمخالفات والزي والإقامات",
  recruiter: "التوظيف فقط، وعرض الموظفين",
  operations: "المشاريع والمركبات والمهام والرسائل والحضور",
  field: "حساب ميداني: صفحته فقط",
};

const ALL: Module[] = [...MODULES];
const w = (...m: Module[]) => m, r = (...m: Module[]) => m;
const ACCESS: Record<Exclude<Role, "field">, { w: Module[]; r: Module[] }> = {
  admin: { w: ALL, r: ALL },
  data_entry: { w: ALL, r: ALL },
  supervisor: { w: w("dashboard", "recruitment", "hr", "attendance", "violations", "uniforms", "residencies", "tasks", "messages", "operations", "settings"), r: r("finance") },
  monitor: { w: [], r: ALL },
  finance: { w: w("finance"), r: r("dashboard", "hr", "attendance", "violations", "tasks", "operations") },
  hr: { w: w("recruitment", "hr", "attendance", "violations", "uniforms", "residencies"), r: r("dashboard", "tasks", "messages", "operations") },
  recruiter: { w: w("recruitment"), r: r("dashboard", "hr") },
  operations: { w: w("operations", "tasks", "messages", "attendance", "uniforms"), r: r("dashboard", "hr", "recruitment", "violations", "residencies") },
};

/** One role or a list of them (a user may hold several; access is the union). */
export type RoleSet = Role | readonly Role[];
export const rolesOf = (r: RoleSet | { role: Role; roles?: readonly Role[] }): Role[] =>
  typeof r === "string" ? [r] : Array.isArray(r) ? [...(r as readonly Role[])] : (() => { const u = r as { role: Role; roles?: readonly Role[] }; return u.roles?.length ? [...u.roles] : [u.role]; })();
export const hasRole = (u: { role: Role; roles?: readonly Role[] }, role: Role) => rolesOf(u).includes(role);

/** Turns the form's picked roles into the stored shape: admin first (so `role = admin` stays accurate), `field` only alone. */
export function normalizeRoles(input: readonly string[]): { ok: true; roles: Role[] } | { ok: false; error: string } {
  const picked = [...new Set(input)];
  if (!picked.length) return { ok: false, error: "اختر دوراً واحداً على الأقل" };
  if (picked.some((r) => !(ROLES as readonly string[]).includes(r))) return { ok: false, error: "دور غير صحيح" };
  const roles = picked as Role[];
  if (roles.includes("field") && roles.length > 1) return { ok: false, error: "الحساب الميداني لا يجمع مع أدوار ثانية" };
  if (roles.includes("admin")) return { ok: true, roles: ["admin", ...roles.filter((r) => r !== "admin")] };
  return { ok: true, roles };
}

export function canAccess(role: RoleSet, module: Module, mode: Mode): boolean {
  return rolesOf(role).some((r) => {
    if (r === "field") return false;
    const a = ACCESS[r];
    return a.w.includes(module) || (mode === "r" && a.r.includes(module));
  });
}

/** Which sidebar links a role may see (by href prefix). */
const HREF_MODULE: [string, Module][] = [
  ["/recruitment", "recruitment"], ["/people", "hr"], ["/evaluations", "hr"], ["/hr/", "hr"], ["/attendance", "attendance"], ["/violations", "violations"],
  ["/expenses", "finance"], ["/uniforms", "uniforms"], ["/residencies", "residencies"], ["/tasks", "tasks"], ["/messages", "messages"],
  ["/vehicles", "operations"], ["/handovers", "operations"], ["/projects", "operations"], ["/companies", "operations"], ["/offices", "operations"],
  ["/departments", "operations"], ["/teams", "operations"], ["/settings", "settings"],
];
export function canSeeHref(roleSet: RoleSet, href: string): boolean {
  const roles = rolesOf(roleSet), role = roles[0];
  if (href === "/" || href === "/account" || href === "#logout") return role !== "field";
  if (["/hr/users", "/hr/requests", "/countries"].includes(href)) return roles.includes("admin");
  const m = HREF_MODULE.find(([p]) => href === p || href.startsWith(p.endsWith("/") ? p : p + "/"))?.[1];
  return m ? canAccess(roles, m, "r") : roles.includes("admin");
}
