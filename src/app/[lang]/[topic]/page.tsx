import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSections, getTopic, getTopicSlugs } from "@/lib/content";
import { LANGS, LANG_LABEL, isLang, t } from "@/lib/i18n";
import { SectionTick } from "@/components/progress";

type Props = { params: Promise<{ lang: string; topic: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGS.flatMap((lang) => getTopicSlugs().map((topic) => ({ lang, topic })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, topic: slug } = await params;
  const topic = isLang(lang) ? getTopic(slug, lang) : null;
  return topic ? { title: topic.title, description: topic.summary } : {};
}

export default async function TopicPage({ params }: Props) {
  const { lang, topic: slug } = await params;
  if (!isLang(lang)) notFound();
  const topic = getTopic(slug, lang);
  if (!topic) notFound();
  const d = t(lang);
  const sections = getSections(slug, lang);

  return (
    <>
      <p className="crumbs">
        <Link href={`/${lang}`}>{d.allTopics}</Link>
      </p>
      <h1>{topic.title}</h1>
      <p className="lede">{topic.summary}</p>
      {topic.lang !== lang && <p className="fallback">{d.fallback(LANG_LABEL[topic.lang])}</p>}

      {topic.links.length > 0 && (
        <p className="links">
          {topic.links.map((l) => (
            <a key={l.url} href={l.url}>
              {l.label}
            </a>
          ))}
        </p>
      )}

      <div className="practice">
        {topic.quizCount > 0 && (
          <Link className="button" href={`/${lang}/${slug}/quiz`}>
            {d.takeQuiz} ({topic.quizCount})
          </Link>
        )}
        {topic.flashcardCount > 0 && (
          <Link className="button" href={`/${lang}/${slug}/flashcards`}>
            {d.flashcards} ({topic.flashcardCount})
          </Link>
        )}
      </div>

      <h2>{d.guide}</h2>
      <ol className="sections">
        {sections.map((s) => (
          <li key={s.slug}>
            <SectionTick topic={slug} slug={s.slug} lang={lang} />
            <span className="num">{s.number}.</span>
            <Link href={`/${lang}/${slug}/${s.slug}`}>{s.title}</Link>
            {s.summary && <span className="sum">{s.summary}</span>}
          </li>
        ))}
      </ol>
    </>
  );
}
