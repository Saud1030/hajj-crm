import Link from "next/link";
import DeleteButton from "@/components/DeleteButton";
import { Page, Card, Field, SelectField, Table } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { listPartners } from "../org/actions";
import { listProjects, createProjectAction } from "./actions";

export default async function Projects() {
  const [rows, partners] = await Promise.all([listProjects(), listPartners()]);
  return (
    <Page title="إدارة المشاريع">
      <Card title="مشروع جديد">
        <ActionForm action={createProjectAction}>
          <Field label="الاسم" name="name" required />
          <SelectField label="الشركة" name="partnerCompanyId" options={[{ value: "", label: "—" }, ...partners.map((c) => ({ value: c.id, label: c.name }))]} />
          <Field label="مبلغ المشروع (ريال)" name="amount" type="number" placeholder="0.00" />
          <Field label="البداية" name="startDate" type="date" />
          <Field label="النهاية" name="endDate" type="date" />
        </ActionForm>
      </Card>
      <Table head={["المشروع", "الشركة", "المبلغ", "البداية", "النهاية", ""]} rows={rows.map((p) => [<Link key="l" href={`/projects/${p.id}`} className="text-[#3b4a7a] underline">{p.name}</Link>, p.partnerName ?? "—", p.amount ? Number(p.amount).toLocaleString("en-US") + " ر.س" : "—", p.startDate ?? "—", p.endDate ?? "—", <DeleteButton key="del" kind="project" id={p.id} confirmText="حذف المشروع نهائياً؟ تُحذف تعييناته ويُفك ارتباطه بالمتقدمين والمصروفات." />])} />
    </Page>
  );
}
