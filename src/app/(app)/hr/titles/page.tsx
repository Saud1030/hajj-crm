import { Page } from "@/components/ui";
import LookupManager from "@/components/LookupManager";

export default function Titles() {
  return <Page title="التسميات"><LookupManager kind="title" title="المسميات الوظيفية" path="/hr/titles" /></Page>;
}
