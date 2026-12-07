import { Page, Card } from "@/components/ui";
import ActionForm from "@/components/ActionForm";
import IdScanner from "@/components/IdScanner";
import ApplicantFields from "../RegisterForm";
import { addApplicantAction } from "../actions";

export default function Register() {
  return (
    <Page title="تسجيل المرشح">
      <Card><ActionForm action={addApplicantAction}><IdScanner /><ApplicantFields /></ActionForm></Card>
    </Page>
  );
}
