import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSections, getTopic, getTopics } from "@/lib/content";
import { SectionTick } from "@/components/progress";

type Props = { params: Promise<{ topic: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getTopics().map((t) => ({ topic: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = getTopic((await params).topic);
  return topic ? { title: topic.title, description: topic.summary } : {};
}

export default async function TopicPage({ params }: Props) {
  const slug = (await params).topic;
  const topic = getTopic(slug);
  if (!topic) notFound();
  const sections = getSections(slug);

  return (
    <>
      <p className="crumbs">
        <Link href="/">All topics</Link>
      </p>
      <h1>{topic.title}</h1>
      <p className="lede">{topic.summary}</p>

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
          <Link className="button" href={`/${slug}/quiz`}>
            Take the quiz ({topic.quizCount})
          </Link>
        )}
        {topic.flashcardCount > 0 && (
          <Link className="button" href={`/${slug}/flashcards`}>
            Viva flashcards ({topic.flashcardCount})
          </Link>
        )}
      </div>

      <h2>Guide</h2>
      <ol className="sections">
        {sections.map((s) => (
          <li key={s.slug}>
            <SectionTick topic={slug} slug={s.slug} />
            <span className="num">{s.number}.</span>
            <Link href={`/${slug}/${s.slug}`}>{s.title}</Link>
            {s.summary && <span className="sum">{s.summary}</span>}
          </li>
        ))}
      </ol>
    </>
  );
}
