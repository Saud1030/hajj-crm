import { Page } from "@/components/ui";
import LookupManager from "@/components/LookupManager";
import { requireRole } from "@/lib/guard";

export default async function ExpenseTypes() {
  await requireRole("admin");
  return <Page title="أنواع النفقات"><LookupManager kind="expense_category" title="تصنيفات النفقات" path="/expenses/types" /></Page>;
}
