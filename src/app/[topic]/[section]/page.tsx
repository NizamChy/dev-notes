import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getSection, getSections, getTopic, getTopics } from "@/lib/content";
import { HeadTick, MarkRead } from "@/components/progress";

type Props = { params: Promise<{ topic: string; section: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getTopics().flatMap((t) => getSections(t.slug).map((s) => ({ topic: t.slug, section: s.slug })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topic, section } = await params;
  const s = getSections(topic).find((x) => x.slug === section);
  const t = getTopic(topic);
  return s && t ? { title: `${s.title} (${t.title})`, description: s.summary } : {};
}

export default async function SectionPage({ params }: Props) {
  const { topic: topicSlug, section: slug } = await params;
  const topic = getTopic(topicSlug);
  const section = await getSection(topicSlug, slug);
  if (!topic || !section) notFound();

  const all = getSections(topicSlug);
  const i = all.findIndex((s) => s.slug === slug);
  const prev = all[i - 1];
  const next = all[i + 1];

  return (
    <article>
      <p className="crumbs">
        <Link href={`/${topicSlug}`}>{topic.title}</Link> &nbsp;/&nbsp; Section {section.number} of {all.length}
      </p>
      <header className="section-head">
        <HeadTick topic={topicSlug} slug={slug} />
        <h1>{section.title}</h1>
        {section.summary && <p className="lede">{section.summary}</p>}
      </header>

      <div className="prose" dangerouslySetInnerHTML={{ __html: section.html }} />

      <footer className="section-foot">
        <MarkRead topic={topicSlug} slug={slug} />
        <nav className="pager" aria-label="Sections">
          {prev && <Link href={`/${topicSlug}/${prev.slug}`}>Back: {prev.title}</Link>}
          {next ? (
            <Link href={`/${topicSlug}/${next.slug}`}>Next: {next.title}</Link>
          ) : (
            <Link href={`/${topicSlug}/quiz`}>Finished. Take the quiz</Link>
          )}
        </nav>
      </footer>
    </article>
  );
}
