import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSection, getSections, getTopic, getTopicSlugs } from "@/lib/content";
import { HTML_LANG, LANGS, LANG_LABEL, isLang, t } from "@/lib/i18n";
import { HeadTick, MarkRead } from "@/components/progress";

type Props = { params: Promise<{ lang: string; topic: string; section: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGS.flatMap((lang) =>
    getTopicSlugs().flatMap((topic) => getSections(topic, lang).map((s) => ({ lang, topic, section: s.slug }))),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, topic, section } = await params;
  if (!isLang(lang)) return {};
  const s = getSections(topic, lang).find((x) => x.slug === section);
  const tp = getTopic(topic, lang);
  return s && tp ? { title: `${s.title} (${tp.title})`, description: s.summary } : {};
}

export default async function SectionPage({ params }: Props) {
  const { lang, topic: topicSlug, section: slug } = await params;
  if (!isLang(lang)) notFound();
  const topic = getTopic(topicSlug, lang);
  const section = await getSection(topicSlug, slug, lang);
  if (!topic || !section) notFound();
  const d = t(lang);

  const all = getSections(topicSlug, lang);
  const i = all.findIndex((s) => s.slug === slug);
  const prev = all[i - 1];
  const next = all[i + 1];
  const base = `/${lang}/${topicSlug}`;

  return (
    <article>
      <p className="crumbs">
        <Link href={base}>{topic.title}</Link> &nbsp;/&nbsp; {d.sectionOf(section.number, all.length)}
      </p>
      <header className="section-head">
        <HeadTick topic={topicSlug} slug={slug} />
        <h1>{section.title}</h1>
        {section.summary && <p className="lede">{section.summary}</p>}
      </header>
      {topic.lang !== lang && <p className="fallback">{d.fallback(LANG_LABEL[topic.lang])}</p>}

      <div className="prose" lang={HTML_LANG[topic.lang]} dangerouslySetInnerHTML={{ __html: section.html }} />

      <footer className="section-foot">
        <MarkRead topic={topicSlug} slug={slug} lang={lang} />
        <nav className="pager" aria-label={d.guide}>
          {prev && (
            <Link href={`${base}/${prev.slug}`}>
              {d.back}: {prev.title}
            </Link>
          )}
          {next ? (
            <Link href={`${base}/${next.slug}`}>
              {d.next}: {next.title}
            </Link>
          ) : (
            <Link href={`${base}/quiz`}>{d.finished}</Link>
          )}
        </nav>
      </footer>
    </article>
  );
}
