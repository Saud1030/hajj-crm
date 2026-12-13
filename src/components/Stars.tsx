/** Read-only rating shown as ★★★☆☆ plus the number. */
export default function Stars({ v }: { v: number }) {
  const full = Math.round(v);
  return <span className="whitespace-nowrap" title={`${v} من 5`}><span className="text-amber-500">{"★".repeat(full)}<span className="text-gray-300">{"★".repeat(5 - full)}</span></span> <span className="text-xs text-gray-500">{v}</span></span>;
}
