import { Page, Card, Field, SelectField, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listUsers, createUserAction, setUserActive } from "./actions";

export default async function UsersPage() {
  const us = await listUsers();
  return (
    <Page title="إدارة المستخدمين">
      <Card title="مستخدم جديد">
        <ActionForm action={createUserAction}>
          <Field label="الاسم" name="name" required />
          <Field label="البريد" name="email" type="email" required />
          <Field label="كلمة المرور" name="password" type="password" required />
          <SelectField label="الدور" name="role" required options={[{ value: "data_entry", label: "مدخل بيانات" }, { value: "admin", label: "مدير" }, { value: "field", label: "ميداني (موظف/مرشد)" }]} />
          <PersonSelect required={false} label="الشخص (للحساب الميداني)" />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "البريد", "الدور", "الحالة", ""]} rows={us.map((u) => [
        u.name, u.email, u.role === "admin" ? "مدير" : u.role === "field" ? "ميداني" : "مدخل بيانات",
        u.active ? <Badge key="a" tone="green">فعّال</Badge> : <Badge key="a" tone="gray">موقوف</Badge>,
        <form key="f" action={setUserActive.bind(null, u.id, !u.active)}><button className="text-[#3b4a7a] underline">{u.active ? "إيقاف" : "تفعيل"}</button></form>,
      ])} />
    </Page>
  );
}
