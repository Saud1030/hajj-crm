import { SelectField } from "./ui";
import { searchPeople } from "@/app/(app)/people/actions";

export default async function PersonSelect({ name = "personId", label = "الشخص", required = true }: { name?: string; label?: string; required?: boolean }) {
  const ps = await searchPeople({});
  return <SelectField label={label} name={name} required={required} options={ps.map((p) => ({ value: p.id, label: `${p.fullName} (${p.nationalId})` }))} />;
}
