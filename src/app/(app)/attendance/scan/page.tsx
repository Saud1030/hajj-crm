import { Page } from "@/components/ui";
import CardScanner from "@/components/CardScanner";
import { requireAccess } from "@/lib/guard";

export default async function ScanPage() {
  await requireAccess("attendance", "w");
  return <Page title="تسجيل الحضور بمسح البطاقة"><CardScanner /></Page>;
}
