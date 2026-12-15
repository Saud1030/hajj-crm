import { ROLES, ROLE_LABEL } from "@/lib/roles";

/** Several roles at once (checkboxes, name="roles"). Access is the union of all picked roles. */
export default function RolePicker({ defaults = [], label = "الأدوار (تقدر تختار أكثر من دور)" }: { defaults?: string[]; label?: string }) {
  return (
    <fieldset className="grid gap-1 text-sm sm:col-span-2">
      <legend className="mb-1 text-gray-600">{label} *</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-lg border border-gray-300 bg-white px-3 py-2">
        {ROLES.map((r) => (
          <label key={r} className="flex items-center gap-1.5"><input type="checkbox" name="roles" value={r} defaultChecked={defaults.includes(r)} /> {ROLE_LABEL[r]}</label>
        ))}
      </div>
      <p className="text-xs text-gray-500">الحساب الميداني ما يجمع مع أدوار ثانية، والمدير يشمل كل الصلاحيات.</p>
    </fieldset>
  );
}
