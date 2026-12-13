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

export function canAccess(role: Role, module: Module, mode: Mode): boolean {
  if (role === "field") return false;
  const a = ACCESS[role];
  return a.w.includes(module) || (mode === "r" && a.r.includes(module));
}

/** Which sidebar links a role may see (by href prefix). */
const HREF_MODULE: [string, Module][] = [
  ["/recruitment", "recruitment"], ["/people", "hr"], ["/evaluations", "hr"], ["/hr/", "hr"], ["/attendance", "attendance"], ["/violations", "violations"],
  ["/expenses", "finance"], ["/uniforms", "uniforms"], ["/residencies", "residencies"], ["/tasks", "tasks"], ["/messages", "messages"],
  ["/vehicles", "operations"], ["/handovers", "operations"], ["/projects", "operations"], ["/companies", "operations"], ["/offices", "operations"],
  ["/departments", "operations"], ["/teams", "operations"], ["/settings", "settings"],
];
export function canSeeHref(role: Role, href: string): boolean {
  if (href === "/" || href === "/account" || href === "#logout") return role !== "field";
  if (["/hr/users", "/hr/requests", "/countries"].includes(href)) return role === "admin";
  const m = HREF_MODULE.find(([p]) => href === p || href.startsWith(p.endsWith("/") ? p : p + "/"))?.[1];
  return m ? canAccess(role, m, "r") : role === "admin";
}
