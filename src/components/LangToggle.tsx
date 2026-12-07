"use client";

/** Switches the UI language by setting the `lang` cookie and reloading. */
export default function LangToggle({ lang, className = "" }: { lang: "ar" | "en"; className?: string }) {
  const next = lang === "en" ? "ar" : "en";
  return (
    <button type="button" className={`rounded border border-current px-2 py-1 text-xs ${className}`}
      onClick={() => { document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`; location.reload(); }}>
      {lang === "en" ? "عربي" : "English"}
    </button>
  );
}
