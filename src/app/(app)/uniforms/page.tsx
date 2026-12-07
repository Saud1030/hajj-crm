import { Page, Card, Field, Table, Badge } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listUniforms, issueUniformAction, returnUniformForm } from "./actions";

export default async function Uniforms() {
  const rows = await listUniforms();
  return (
    <Page title="إدارة الزي الرسمي">
      <Card title="تسليم زي">
        <ActionForm action={issueUniformAction}>
          <PersonSelect />
          <Field label="الصنف" name="item" required />
          <Field label="المقاس" name="size" />
          <Field label="تاريخ التسليم" name="issuedAt" type="date" />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "الصنف", "المقاس", "التسليم", "الحالة"]} rows={rows.map((u) => [u.personName, u.item, u.size ?? "—", u.issuedAt,
        u.returnedAt ? <Badge key="b" tone="green">مستلم {u.returnedAt}</Badge> : <form key="b" action={returnUniformForm.bind(null, u.id)}><button className="text-[#3b4a7a] underline">استلام</button></form>])} />
    </Page>
  );
}
