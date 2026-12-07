import type { Metadata } from "next";
import "./globals.css";
import { getLang } from "@/lib/i18n/lang";
import LangTranslator from "@/components/LangTranslator";

export const metadata: Metadata = { title: "نظام إدارة الموظفين والمرشدين", description: "إدارة الموظفين والمرشدين" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  const en = lang === "en";
  return (
    <html lang={lang} dir={en ? "ltr" : "rtl"} data-lang={lang}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap" rel="stylesheet" />
        {en && <style>{`html[data-lang=en]:not([data-t]) body{visibility:hidden}`}</style>}
        {en && <noscript><style>{`html[data-lang=en] body{visibility:visible!important}`}</style></noscript>}
      </head>
      <body>
        {children}
        {en && <LangTranslator />}
      </body>
    </html>
  );
}
