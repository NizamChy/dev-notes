import Link from "next/link";
import { notFound } from "next/navigation";
import { getSections, getTopics } from "@/lib/content";
import { isLang, t } from "@/lib/i18n";
import { TopicProgress } from "@/components/progress";

type Props = { params: Promise<{ lang: string }> };

export default async function Home({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const d = t(lang);
  const topics = getTopics(lang);

  return (
    <>
      <h1>{d.homeTitle}</h1>
      <p className="lede">{d.homeLede}</p>

      {topics.length === 0 ? (
        <p>{d.noTopics}</p>
      ) : (
        <ul className="topics">
          {topics.map((topic) => (
            <li key={topic.slug} className="topic">
              <TopicProgress
                topic={topic.slug}
                slugs={getSections(topic.slug, lang).map((s) => s.slug)}
                lang={lang}
              />
              <h2>
                <Link href={`/${lang}/${topic.slug}`}>{topic.title}</Link>
              </h2>
              <p>{topic.summary}</p>
              <p className="counts">
                {d.counts(topic.sectionCount, topic.quizCount, topic.flashcardCount)}
                {topic.tags.length > 0 && <> &nbsp;/&nbsp; {topic.tags.join(", ")}</>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
