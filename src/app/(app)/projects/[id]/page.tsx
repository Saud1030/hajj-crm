import { Page, Card, Table } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import PersonSelect from "@/components/PersonSelect";
import { listAssigned, assignPersonAction, unassignPerson } from "../actions";

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const rows = await listAssigned(id);
  return (
    <Page title="تفاصيل المشروع">
      <Card title="تعيين شخص"><ActionForm action={assignPersonAction.bind(null, id)}><PersonSelect /></ActionForm></Card>
      <Table head={["الاسم", "النوع", ""]} rows={rows.map((r) => [r.fullName, r.kind === "guide" ? "مرشد" : "موظف", <form key="u" action={unassignPerson.bind(null, id, r.id)}><button className="text-red-700 underline">إزالة</button></form>])} />
    </Page>
  );
}
