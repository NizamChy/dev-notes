import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import "../globals.css";
import { fontVars, themeScript } from "@/lib/fonts";
import { HTML_LANG, LANGS, isLang, t } from "@/lib/i18n";
import { LanguageSwitch, ThemeToggle } from "@/components/Controls";
import Signature from "@/components/Signature";

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

export const metadata: Metadata = {
  title: { default: "dev-notes", template: "%s | dev-notes" },
  description: "Web development notes in Bangla, English and Banglish: guides, quizzes and flashcards for real projects.",
};

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = t(lang);

  return (
    <html lang={HTML_LANG[lang]} className={fontVars} data-lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip" href="#main">
          {d.skip}
        </a>
        <header className="masthead">
          <div className="brand-wrap">
            <Link href={`/${lang}`} className="brand">
              <Signature />
              <span className="brand-name">dev-notes</span>
            </Link>
            <span className="brand-note">{d.brandNote}</span>
          </div>
          <div className="controls">
            <LanguageSwitch current={lang} label={d.language} />
            <ThemeToggle toLight={d.toLight} toDark={d.toDark} />
          </div>
        </header>
        <main id="main" className="page">
          {children}
        </main>
        <footer className="footer">
          <Signature className="signature signature-sm" />
          <p>
            {d.footerBy} <a href="https://github.com/NizamChy">NizamChy</a>. {d.footerSource}{" "}
            <a href="https://github.com/NizamChy/dev-notes">GitHub</a>.
          </p>
        </footer>
      </body>
    </html>
  );
}
