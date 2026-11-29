"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useState } from "react";
import { LANGS, LANG_COOKIE, LANG_LABEL, type Lang } from "@/lib/i18n";

const THEME_KEY = "dev-notes-theme";

export function LanguageSwitch({ current, label }: { current: Lang; label: string }) {
  const pathname = usePathname() ?? `/${current}`;
  const rest = pathname.replace(/^\/[^/]+/, "");

  const remember = (lang: Lang) => {
    document.cookie = `${LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <nav className="switch" aria-label={label}>
      {LANGS.map((lang) => (
        <Link
          key={lang}
          href={`/${lang}${rest}`}
          lang={lang === "en" ? "en" : lang === "bn" ? "bn" : "bn-Latn"}
          aria-current={lang === current ? "true" : undefined}
          onClick={() => remember(lang)}
        >
          {LANG_LABEL[lang]}
        </Link>
      ))}
    </nav>
  );
}

type Theme = "light" | "dark";

/** Put the saved choice back on <html>. Switching language re-renders <html> and drops data-theme. */
const applySaved = () => {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
  } catch {
    /* storage blocked: follow the system theme */
  }
};

const currentTheme = (): Theme => {
  const set = document.documentElement.dataset.theme;
  if (set === "light" || set === "dark") return set;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};

export function ThemeToggle({ toLight, toDark }: { toLight: string; toDark: string }) {
  const [theme, setTheme] = useState<Theme | null>(null);
  const pathname = usePathname();

  // before paint on every navigation, so a language switch never flashes the other theme
  useLayoutEffect(() => {
    applySaved();
    setTheme(currentTheme());
  }, [pathname]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setTheme(currentTheme());
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const flip = () => {
    const next: Theme = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* storage blocked: choice lasts for this page only */
    }
    setTheme(next);
  };

  const label = theme === "dark" ? toLight : toDark;

  return (
    <button type="button" className="theme-toggle" onClick={flip} aria-label={label} title={label}>
      {/* sun when dark (go light), moon when light (go dark); hidden until the theme is known */}
      <svg viewBox="0 0 24 24" aria-hidden="true" style={{ visibility: theme ? "visible" : "hidden" }}>
        {theme === "dark" ? (
          <g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
          </g>
        ) : (
          <path
            d="M20.2 14.6A8.3 8.3 0 0 1 9.4 3.8a8.3 8.3 0 1 0 10.8 10.8Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </button>
  );
}
