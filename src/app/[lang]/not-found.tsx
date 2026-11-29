import Link from "next/link";
import { DEFAULT_LANG, t } from "@/lib/i18n";

// not-found gets no params, so it speaks the default language and links the other two.
export default function NotFound() {
  const d = t(DEFAULT_LANG);
  return (
    <>
      <h1>{d.notFoundTitle}</h1>
      <p>
        {d.notFoundBody} <Link href={`/${DEFAULT_LANG}`}>{d.notFoundLink}</Link>.
      </p>
      <p className="counts">
        <Link href="/en">English</Link> &nbsp;/&nbsp; <Link href="/bn">বাংলা</Link>
      </p>
    </>
  );
}
