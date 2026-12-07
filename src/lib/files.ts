/** Private files live in Blob under `<companyId>/...` and are served only through /api/file (signed-in staff). */
export const fileUrl = (pathname: string) => `/api/file?p=${encodeURIComponent(pathname)}`;

/** Returns the URL when it points at a file inside `<companyId>/<prefix>`, otherwise null, so forms cannot reference other tenants' or external files. */
export function ownFileUrl(companyId: string, url: string | null | undefined, prefix = ""): string | null {
  if (!url) return null;
  const m = /^\/api\/file\?p=([^&]+)$/.exec(url.trim());
  if (!m) return null;
  let p: string;
  try { p = decodeURIComponent(m[1]); } catch { return null; }
  if (p.includes("..") || !p.startsWith(`${companyId}/${prefix}`)) return null;
  return fileUrl(p);
}

export const safeName = (n: string) => n.replace(/[^\w.\-]/g, "_").slice(-60) || "file";
