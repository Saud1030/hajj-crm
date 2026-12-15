import { Page, Card, Field } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { getSession } from "@/lib/session";
import { changePasswordAction } from "../hr/users/actions";
import { ROLE_LABEL, rolesOf } from "@/lib/roles";
import { logoutAction } from "@/app/login/actions";

export default async function Account() {
  const s = await getSession();
  return (
    <Page title="تغيير كلمة المرور">
      <Card title="بياناتي"><p>{s?.name} — {s ? rolesOf(s).map((r) => ROLE_LABEL[r]).join("، ") : ""}</p></Card>
      <Card title="تغيير كلمة المرور">
        <ActionForm action={changePasswordAction}>
          <Field label="الحالية" name="old" type="password" required />
          <Field label="الجديدة" name="new" type="password" required />
        </ActionForm>
      </Card>
      <form action={logoutAction}><button className="rounded-lg bg-red-700 px-5 py-2 text-white">تسجيل الخروج</button></form>
    </Page>
  );
}
