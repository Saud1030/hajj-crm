import LangToggle from "@/components/LangToggle";
import type { Lang } from "@/lib/i18n/lang";

// Eight-point star tile, drawn in gold at low opacity over the dark header.
const PATTERN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><g fill='none' stroke='#fc950a' stroke-opacity='.22' stroke-width='1.2'><rect x='14' y='14' width='36' height='36'/><rect x='14' y='14' width='36' height='36' transform='rotate(45 32 32)'/><circle cx='32' cy='32' r='6'/></g></svg>`,
)}")`;

/** The applicant-facing frame: patterned dark header with a white card over it. */
export default function ApplicantShell({ lang, title, subtitle, children }: { lang: Lang; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#f6f1ea] pb-10">
      <header className="relative overflow-hidden bg-[#260b14] px-5 pb-14 pt-5 text-center text-white" style={{ backgroundImage: PATTERN }}>
        <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-l from-transparent via-[#fc950a] to-transparent" />
        <div className="mx-auto flex max-w-lg justify-end"><LangToggle lang={lang} className="bg-white/10 text-white" /></div>
        <h1 className="mt-4 text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-white/75">{subtitle}</p>
      </header>
      <main className="relative z-10 mx-auto -mt-8 max-w-lg px-4">
        <div className="rounded-3xl bg-white p-5 shadow-xl shadow-[#260b14]/10">{children}</div>
        <p className="mt-4 text-center text-xs text-gray-500">بياناتك تُستخدم لأغراض التوظيف فقط</p>
      </main>
    </div>
  );
}
