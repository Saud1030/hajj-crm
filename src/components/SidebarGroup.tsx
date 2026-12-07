"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";

export default function SidebarGroup({ label, hrefs, children }: { label: string; hrefs: string[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = hrefs.some((h) => (h === "/" ? pathname === "/" : pathname === h || pathname.startsWith(h + "/")));
  const [open, setOpen] = useState(active);
  return (
    <div className="rounded-lg">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={`flex w-full items-center justify-between rounded-lg px-4 py-2.5 font-medium hover:bg-white/10 ${active ? "bg-white/10" : ""}`}
      >
        <span>{label}</span>
        <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-90" : "-rotate-90"}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 5l-5 5 5 5" />
        </svg>
      </button>
      {open && <div className="pr-4 space-y-0.5">{children}</div>}
    </div>
  );
}
