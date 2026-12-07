import { notFound } from "next/navigation";
import Tracker from "@/components/Tracker";
import { resolveToken } from "@/lib/locations";

export default async function TokenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const p = await resolveToken(token);
  if (!p) notFound();
  return <Tracker name={p.fullName} token={token} />;
}
