import { logoutAction } from "@/app/login/actions";
import Link from "next/link";
import Image from "next/image";
import SidebarGroup from "./SidebarGroup";
import LangToggle from "./LangToggle";
import { getLang } from "@/lib/i18n/lang";
import { canSeeHref, type RoleSet } from "@/lib/roles";

const LOGOUT = "#logout";
export const MENU: { label: string; href?: string; children?: { label: string; href: string }[] }[] = [
  { label: "لوحة التحكم", children: [
    { label: "لوحة القيادة", href: "/" },
  ] },
  { label: "التوظيف", children: [
    { label: "بحث", href: "/recruitment" },
    { label: "تسجيل المرشح", href: "/recruitment/register" },
    { label: "رابط التسجيل", href: "/recruitment/link" },
    { label: "رسائل واتساب", href: "/recruitment/whatsapp" },
    { label: "طباعة البطاقات", href: "/recruitment/cards" },
    { label: "تم اكتمال الملف الشخصي", href: "/recruitment/view/profile-complete" },
    { label: "الملف الشخصي غير مكتمل", href: "/recruitment/view/profile-incomplete" },
    { label: "تم إنشاء الملف الشخصي", href: "/recruitment/view/profile-created" },
    { label: "المرشحون المتقدمون", href: "/recruitment/view/applicants" },
    { label: "اختر للمقابلة", href: "/recruitment/view/selected" },
    { label: "تم إجراء مقابلة", href: "/recruitment/view/interviewed" },
    { label: "بانتظار جولة ميدانية", href: "/recruitment/view/field-tour" },
    { label: "المرشحون كمرشدين", href: "/recruitment/view/nominated" },
    { label: "موظف دائم", href: "/recruitment/view/permanent" },
    { label: "موظف مؤقت", href: "/recruitment/view/temporary" },
    { label: "موظف على أساس العقد", href: "/recruitment/view/contract" },
    { label: "تم إنهاء الخدمة", href: "/recruitment/view/terminated" },
    { label: "مستقيل", href: "/recruitment/view/resigned" },
    { label: "انتهى العمل", href: "/recruitment/view/ended" },
    { label: "تم رفض طلب الوظيفة", href: "/recruitment/view/rejected" },
    { label: "طلبات العمل", href: "/recruitment/applications" },
    { label: "الوظائف الشاغرة", href: "/recruitment/vacancies" },
    { label: "تعيين الشركة", href: "/recruitment/assign-company" },
    { label: "سؤال في مقابلة", href: "/recruitment/questions" },
    { label: "موعد للمقابلة", href: "/recruitment/appointments" },
    { label: "فتحات موعد المقابلة", href: "/recruitment/slots" },
    { label: "مقابلة مع مرشح", href: "/recruitment/interview" },
  ] },
  { label: "الموارد البشرية", children: [
    { label: "الموظفون", href: "/people" },
    { label: "تقييم الموظفين", href: "/evaluations" },
    { label: "التسميات", href: "/hr/titles" },
    { label: "إدارة الاتفاق", href: "/hr/contracts" },
    { label: "إدارة المستخدمين", href: "/hr/users" },
    { label: "طلبات الحسابات", href: "/hr/requests" },
    { label: "حالة طوارئ", href: "/hr/emergencies" },
    { label: "حقوق التعيين", href: "/hr/entitlements" },
  ] },
  { label: "الحضور والموقع", children: [
    { label: "مراقبة الحضور", href: "/attendance" },
    { label: "مسح البطاقة للحضور", href: "/attendance/scan" },
    { label: "الغائبون اليوم", href: "/attendance/absent" },
    { label: "خريطة اليوم", href: "/attendance/map" },
    { label: "مراقبة الموقع", href: "/attendance/locations" },
  ] },
  { label: "المخالفات والجزاءات", children: [
    { label: "أنواع الغرامات", href: "/violations/types" },
    { label: "إدارة الغرامات", href: "/violations" },
  ] },
  { label: "المصروفات", children: [
    { label: "أنواع النفقات", href: "/expenses/types" },
    { label: "إدارة النفقات", href: "/expenses" },
  ] },
  { label: "الزي الرسمي", children: [
    { label: "إدارة الزي الرسمي", href: "/uniforms" },
    { label: "تقرير موحد", href: "/uniforms/report" },
    { label: "تقرير مكتب موحد", href: "/uniforms/office-report" },
  ] },
  { label: "الإقامات والجهات الحكومية", children: [
    { label: "الإقامات", href: "/residencies" },
    { label: "إقامة مقيدة من قبل الحكومة", href: "/residencies/restricted" },
  ] },
  { label: "المهام والتواصل", children: [
    { label: "إدارة المهام", href: "/tasks" },
    { label: "إرسال رسائل", href: "/messages" },
    { label: "إضافة مركبة", href: "/vehicles" },
    { label: "التسليم والاستلام", href: "/handovers" },
  ] },
  { label: "المشاريع والعمليات", children: [
    { label: "إدارة المشاريع", href: "/projects" },
    { label: "الشركات", href: "/companies" },
    { label: "مكتب الشركة", href: "/offices" },
    { label: "الأقسام", href: "/departments" },
    { label: "إدارة الفريق", href: "/teams" },
  ] },
  { label: "البيانات الأساسية / الإعدادات", children: [
    { label: "إدارة البلد", href: "/countries" },
  ] },
  { label: "الحساب", children: [
    { label: "تغيير كلمة المرور", href: "/account" },
    { label: "تسجيل الخروج", href: LOGOUT },
  ] },
];

export default async function Sidebar({ role }: { role: RoleSet }) {
  const lang = await getLang();
  const item = "block rounded-lg px-4 py-2.5 hover:bg-white/10";
  return (
    <aside className="print:hidden w-64 shrink-0 bg-[#3b4a7a] text-white sticky top-0 h-screen overflow-y-auto self-start p-3 space-y-1 text-sm">
      <Link href="/" className="mb-3 flex items-center gap-3 rounded-xl bg-white px-3 py-2">
        <Image src="/logo.png" alt="مايتي هاندز" width={44} height={38} className="h-auto w-11" />
      </Link>
      {MENU.map((m) =>
        m.children ? (
          <SidebarGroup key={m.label} label={m.label} hrefs={m.children.map((c) => c.href).filter((h) => h !== LOGOUT)}>
            {m.children.filter((c) => canSeeHref(role, c.href)).map((c) => c.href === LOGOUT
              ? <form key={c.href} action={logoutAction}><button className={`${item} w-full text-right text-white/80`}>{c.label}</button></form>
              : <Link key={c.href} href={c.href} className={`${item} text-white/80`}>{c.label}</Link>)}
          </SidebarGroup>
        ) : (
          canSeeHref(role, m.href!) && <Link key={m.href} href={m.href!} className={item}>{m.label}</Link>
        ),
      )}
      <div className="pt-3"><LangToggle lang={lang} className="text-white/80" /></div>
    </aside>
  );
}
