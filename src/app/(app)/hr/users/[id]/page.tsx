import { notFound } from "next/navigation";
import { Page, Card, Field, Badge } from "@/components/ui";
import RolePicker from "@/components/RolePicker";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import DeleteUserButton from "@/components/DeleteUserButton";
import { ROLE_LABEL, ROLE_HINT, type Role } from "@/lib/roles";
import { getSession } from "@/lib/session";
import { getUser, updateUserRoleAction, resetUserPasswordAction, deleteUser, setUserActive } from "../actions";

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => <div className="flex gap-3 border-b py-2 text-sm"><span className="w-40 shrink-0 text-gray-500">{k}</span><span className="min-w-0 break-words">{v || "—"}</span></div>;

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [u, me] = await Promise.all([getUser(id), getSession()]);
  if (!u) notFound();
  const mine = u.id === me?.userId;
  return (
    <Page title={u.name}>
      <Card title="بيانات المستخدم">
        <Row k="الاسم" v={u.name} />
        <Row k="البريد" v={<span dir="ltr">{u.email}</span>} />
        <Row k="الأدوار" v={<ul className="grid gap-1">{[u.role, ...(u.extraRoles ?? [])].map((r) => <li key={r}><b>{ROLE_LABEL[r as Role] ?? r}</b> — <span className="text-gray-600">{ROLE_HINT[r as Role] ?? ""}</span></li>)}</ul>} />
        <Row k="الحالة" v={u.active ? <Badge tone="green">فعّال</Badge> : <Badge tone="gray">موقوف</Badge>} />
        <Row k="تاريخ الإنشاء" v={new Date(u.createdAt).toLocaleString("en-GB")} />
        <Row k="كلمة المرور" v="مشفّرة ولا يمكن عرضها، تقدر تعيّن كلمة جديدة من الأسفل" />
        {u.personId && <>
          <Row k="الشخص المرتبط" v={`${u.personName} (${u.personKind === "guide" ? "مرشد" : "موظف"})`} />
          <Row k="رقم الهوية" v={u.personNationalId} />
          <Row k="الجوال" v={u.personPhone ? <span dir="ltr">{u.personPhone}</span> : ""} />
          <Row k="الجنسية" v={u.personNationality} />
          <Row k="المسمى" v={u.personTitle} />
        </>}
      </Card>
      {!mine && (
        <>
          <Card title="تغيير الأدوار">
            <ActionForm action={updateUserRoleAction.bind(null, id)} resetOnSuccess={false}>
              <RolePicker defaults={[u.role, ...(u.extraRoles ?? [])]} />
              <PersonSelect required={false} label="الشخص (للحساب الميداني فقط)" />
            </ActionForm>
          </Card>
          <Card title="تعيين كلمة مرور جديدة">
            <ActionForm action={resetUserPasswordAction.bind(null, id)}>
              <Field label="كلمة المرور الجديدة (8 أحرف على الأقل)" name="password" type="password" required />
            </ActionForm>
          </Card>
          <div className="flex items-center gap-6">
            <form action={setUserActive.bind(null, id, !u.active)}><button className="rounded-lg border px-5 py-2">{u.active ? "إيقاف الحساب" : "تفعيل الحساب"}</button></form>
            <DeleteUserButton name={u.name} action={deleteUser.bind(null, id)} redirectTo="/hr/users" />
          </div>
        </>
      )}
    </Page>
  );
}
