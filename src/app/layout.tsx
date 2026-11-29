import type { Metadata } from "next";
import Link from "next/link";
import { Literata, Kalam, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const literata = Literata({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const kalam = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-hand", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "dev-notes", template: "%s | dev-notes" },
  description: "Web development notes in Banglish: guides, quizzes and flashcards for real projects.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${literata.variable} ${kalam.variable} ${mono.variable}`}>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <header className="masthead">
          <Link href="/" className="brand">
            dev-notes
          </Link>
          <span className="brand-note">khata of things I built</span>
        </header>
        <main id="main" className="page">
          {children}
        </main>
        <footer className="footer">
          <p>
            Notes by <a href="https://github.com/NizamChy">NizamChy</a>. Source on{" "}
            <a href="https://github.com/NizamChy/dev-notes">GitHub</a>.
          </p>
        </footer>
      </body>
    </html>
  );
}
