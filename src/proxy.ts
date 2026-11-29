import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LANG, LANG_COOKIE, isLang } from "@/lib/i18n";

/**
 * Every page lives under /bn, /en or /banglish. Anything else ("/", or an old link like
 * "/eventhive-api/request-flow") is sent to the reader's saved language, or Banglish.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";
  if (isLang(first)) return NextResponse.next();

  const saved = request.cookies.get(LANG_COOKIE)?.value ?? "";
  const lang = isLang(saved) ? saved : DEFAULT_LANG;
  const url = request.nextUrl.clone();
  url.pathname = `/${lang}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return NextResponse.redirect(url);
}

export const config = {
  // skip Next internals and any file with an extension (favicon, fonts, images)
  matcher: ["/((?!_next/|api/|.*\\.[\\w]+$).*)"],
};
