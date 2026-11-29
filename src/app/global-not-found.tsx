import type { Metadata } from "next";
import "./globals.css";
import { fontVars, themeScript } from "@/lib/fonts";
import { DEFAULT_LANG, HTML_LANG, t } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Not found | dev-notes",
};

// Used for URLs that match no route at all (there is no root layout above [lang]).
export default function GlobalNotFound() {
  const d = t(DEFAULT_LANG);
  return (
    <html lang={HTML_LANG[DEFAULT_LANG]} className={fontVars} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <header className="masthead">
          <a href={`/${DEFAULT_LANG}`} className="brand">
            dev-notes
          </a>
        </header>
        <main className="page">
          <h1>{d.notFoundTitle}</h1>
          <p>
            {d.notFoundBody} <a href={`/${DEFAULT_LANG}`}>{d.notFoundLink}</a>.
          </p>
          <p className="counts">
            <a href="/en">English</a> &nbsp;/&nbsp; <a href="/bn">বাংলা</a>
          </p>
        </main>
      </body>
    </html>
  );
}
