import { Page } from "@/components/ui";
import LookupManager from "@/components/LookupManager";
import { requireRole } from "@/lib/guard";

export default async function Countries() {
  await requireRole("admin");
  return (
    <Page title="إدارة البلد">
      <LookupManager kind="country" title="الدول" path="/countries" />
      <LookupManager kind="city" title="المدن" path="/countries" />
      <LookupManager kind="nationality" title="الجنسيات" path="/countries" />
    </Page>
  );
}
