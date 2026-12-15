import { rolesOf } from "@/lib/roles";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Sidebar from "@/components/Sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.role === "field") redirect("/me");
  return (
    <div className="flex min-h-screen">
      <Sidebar role={rolesOf(s)} />
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
