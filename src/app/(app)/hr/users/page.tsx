import Link from "next/link";
import { Page, Card, Field, SelectField, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import DeleteUserButton from "@/components/DeleteUserButton";
import { ROLES, ROLE_LABEL, ROLE_HINT, type Role } from "@/lib/roles";
import { getSession } from "@/lib/session";
import { listUsers, createUserAction, setUserActive, deleteUser } from "./actions";

export default async function UsersPage() {
  const [us, me] = await Promise.all([listUsers(), getSession()]);
  const roleOptions = ROLES.map((r) => ({ value: r, label: ROLE_LABEL[r] }));
  return (
    <Page title="إدارة المستخدمين">
      <Card title="مستخدم جديد">
        <ActionForm action={createUserAction}>
          <Field label="الاسم" name="name" required />
          <Field label="البريد" name="email" type="email" required />
          <Field label="كلمة المرور" name="password" type="password" required />
          <SelectField label="الدور" name="role" required options={roleOptions} />
          <PersonSelect required={false} label="الشخص (للحساب الميداني فقط)" />
        </ActionForm>
      </Card>
      <Card title="الأدوار وصلاحياتها">
        <ul className="grid gap-1 text-sm sm:grid-cols-2">
          {ROLES.map((r) => <li key={r}><b>{ROLE_LABEL[r]}:</b> <span className="text-gray-600">{ROLE_HINT[r]}</span></li>)}
        </ul>
      </Card>
      <Table head={["الاسم", "البريد", "الدور", "الحالة", "الشخص المرتبط", "الهوية", "الجوال", "الجنسية", "المسمى", "تاريخ الإنشاء", ""]} rows={us.map((u) => [
        <Link key="n" href={`/hr/users/${u.id}`} className="font-medium text-[#3b4a7a] underline">{u.name}{u.resetRequestedAt && <span className="mr-2 rounded bg-amber-100 px-1.5 text-xs text-amber-800">طلب كلمة مرور</span>}</Link>,
        <span key="e" dir="ltr">{u.email}</span>,
        ROLE_LABEL[u.role as Role] ?? u.role,
        u.active ? <Badge key="a" tone="green">فعّال</Badge> : <Badge key="a" tone="gray">موقوف</Badge>,
        u.personName ?? "—", u.personNationalId ?? "—", u.personPhone ? <span key="p" dir="ltr">{u.personPhone}</span> : "—", u.personNationality ?? "—", u.personTitle ?? "—",
        new Date(u.createdAt).toLocaleDateString("en-GB"),
        u.id === me?.userId ? <span key="s" className="text-gray-400">أنت</span> : (
          <span key="f" className="flex items-center gap-3">
            <form action={setUserActive.bind(null, u.id, !u.active)}><button className="text-[#3b4a7a] underline">{u.active ? "إيقاف" : "تفعيل"}</button></form>
            <DeleteUserButton name={u.name} action={deleteUser.bind(null, u.id)} />
          </span>
        ),
      ])} />
    </Page>
  );
}
