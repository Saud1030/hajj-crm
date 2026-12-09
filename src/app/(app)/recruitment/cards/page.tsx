import Link from "next/link";
import { Page } from "@/components/ui";
import IdCard from "@/components/IdCard";
import PrintButton from "@/components/PrintButton";
import { listApplicants } from "../actions";
import { cardNo } from "@/lib/card";
import { qrSvg, originFromHeaders } from "@/lib/cardview";

const DEAD = ["rejected", "terminated", "resigned", "ended"];
const TABS = [["", "الكل (السارية)"], ["employee", "الموظفون"], ["guide", "المرشدون"]] as const;

export default async function CardsPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  const origin = await originFromHeaders();
  const rows = (await listApplicants()).filter((a) => !DEAD.includes(a.status) && a.photoUrl && (!kind || a.kind === kind)).slice(0, 200);
  const cards = await Promise.all(rows.map(async (a) => ({ a, qr: await qrSvg(`${origin}/card/${a.id}`) })));
  return (
    <Page title="طباعة البطاقات" actions={<PrintButton />}>
      <div className="flex flex-wrap gap-2 print:hidden">
        {TABS.map(([k, l]) => <Link key={k} href={k ? `/recruitment/cards?kind=${k}` : "/recruitment/cards"} className={`rounded-full px-4 py-1.5 text-sm ${(kind ?? "") === k ? "bg-[#3b4a7a] text-white" : "bg-white ring-1 ring-black/10"}`}>{l}</Link>)}
        <span className="self-center text-sm text-gray-500">{cards.length} بطاقة (أول 200)</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-2 print:gap-3">
        {cards.map(({ a, qr }) => <IdCard key={a.id} qr={qr} c={{ id: a.id, fullName: a.fullName, kind: a.kind, profession: a.profession, no: cardNo(a.id), valid: true }} />)}
      </div>
    </Page>
  );
}
