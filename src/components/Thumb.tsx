/** Small clickable preview of a privately stored image (served through /api/file for signed-in staff). */
export default function Thumb({ url, alt, small }: { url?: string | null; alt: string; small?: boolean }) {
  if (!url) return <span className="text-gray-400">—</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer" title={alt}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt={alt} className={`${small ? "h-7 w-7" : "h-10 w-10"} rounded-lg border object-cover`} loading="lazy" />
    </a>
  );
}

/** Large preview card used on detail pages. */
export function PhotoBlock({ url, label }: { url?: string | null; label: string }) {
  return (
    <figure className="grid gap-1.5 text-sm">
      <figcaption className="font-medium text-gray-600">{label}</figcaption>
      {url ? (
        <a href={url} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt={label} className="max-h-72 rounded-xl border bg-gray-50 object-contain" />
        </a>
      ) : <span className="text-gray-400">لا توجد صورة</span>}
    </figure>
  );
}
