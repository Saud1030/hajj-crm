import { SelectField } from "@/components/ui";
import { listPartners } from "../org/actions";
import { listProjects } from "../projects/actions";

/** Company + project selects (plain GET form fields); place inside a <form>. */
export default async function CompanyProjectFilter({ company, project }: { company?: string; project?: string }) {
  const [partners, projects] = await Promise.all([listPartners(), listProjects()]);
  return (
    <>
      <SelectField label="الشركة" name="company" defaultValue={company} options={[{ value: "", label: "كل الشركات" }, ...partners.map((c) => ({ value: c.id, label: c.name }))]} />
      <SelectField label="المشروع" name="project" defaultValue={project} options={[{ value: "", label: "كل المشاريع" }, ...projects.map((p) => ({ value: p.id, label: p.name }))]} />
    </>
  );
}
