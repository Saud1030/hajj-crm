import { Page } from "@/components/ui";
import LookupManager from "@/components/LookupManager";
import { requireRole } from "@/lib/guard";

export default async function Settings() {
  await requireRole("admin");
  return (
    <Page title="البيانات الأساسية / الإعدادات">
      <LookupManager kind="city" title="المدن" path="/settings" />
      <LookupManager kind="nationality" title="الجنسيات" path="/settings" />
      <LookupManager kind="expense_category" title="تصنيفات المصروفات" path="/settings" />
    </Page>
  );
}
