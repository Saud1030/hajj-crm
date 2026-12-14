import { Page, Card, Field, SelectField, Table, Badge } from "@/components/ui";
import DeleteButton from "@/components/DeleteButton";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { SIZES } from "@/lib/uniform-report";
import { listUniforms, issueUniformAction, returnUniformForm, markPrintedForm } from "./actions";

export default async function Uniforms() {
  const rows = await listUniforms();
  return (
    <Page title="إدارة الزي الرسمي">
      <Card title="تسليم زي">
        <ActionForm action={issueUniformAction}>
          <PersonSelect />
          <Field label="الصنف" name="item" required />
          <SelectField label="المقاس" name="size" options={SIZES} />
          <Field label="تاريخ التسليم" name="issuedAt" type="date" />
        </ActionForm>
      </Card>
      <Table head={["الاسم", "الصنف", "المقاس", "التسليم", "الطباعة", "الحالة", ""]} rows={rows.map((u) => [u.personName, u.item, u.size ?? "—", u.issuedAt,
        u.printedAt ? <Badge key="p" tone="green">مطبوع {u.printedAt}</Badge> : <form key="p" action={markPrintedForm.bind(null, u.id)}><button className="text-[#3b4a7a] underline">تم الطباعة</button></form>,
        u.returnedAt ? <Badge key="b" tone="green">مستلم {u.returnedAt}</Badge> : <form key="b" action={returnUniformForm.bind(null, u.id)}><button className="text-[#3b4a7a] underline">استلام</button></form>, <DeleteButton key="del" kind="uniform" id={u.id} />])} />
    </Page>
  );
}
