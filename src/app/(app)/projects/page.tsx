import Link from "next/link";
import { Page, Card, Field, Table } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import { listProjects, createProjectAction } from "./actions";

export default async function Projects() {
  const rows = await listProjects();
  return (
    <Page title="المشاريع والعمليات">
      <Card title="مشروع جديد">
        <ActionForm action={createProjectAction}>
          <Field label="الاسم" name="name" required />
          <Field label="البداية" name="startDate" type="date" />
          <Field label="النهاية" name="endDate" type="date" />
        </ActionForm>
      </Card>
      <Table head={["المشروع", "البداية", "النهاية"]} rows={rows.map((p) => [<Link key="l" href={`/projects/${p.id}`} className="text-[#3b4a7a] underline">{p.name}</Link>, p.startDate ?? "—", p.endDate ?? "—"])} />
    </Page>
  );
}
