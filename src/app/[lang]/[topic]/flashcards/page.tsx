import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFlashcards, getTopic, getTopicSlugs } from "@/lib/content";
import { LANGS, isLang, t } from "@/lib/i18n";
import { Flashcards } from "@/components/Flashcards";

type Props = { params: Promise<{ lang: string; topic: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGS.flatMap((lang) =>
    getTopicSlugs()
      .filter((topic) => getFlashcards(topic, lang).length > 0)
      .map((topic) => ({ lang, topic })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, topic } = await params;
  if (!isLang(lang)) return {};
  const tp = getTopic(topic, lang);
  return tp ? { title: `${t(lang).cardsTitle} (${tp.title})` } : {};
}

export default async function FlashcardsPage({ params }: Props) {
  const { lang, topic: slug } = await params;
  if (!isLang(lang)) notFound();
  const topic = getTopic(slug, lang);
  const cards = getFlashcards(slug, lang);
  if (!topic || cards.length === 0) notFound();
  const d = t(lang);

  return (
    <>
      <p className="crumbs">
        <Link href={`/${lang}/${slug}`}>{topic.title}</Link>
      </p>
      <h1>{d.cardsTitle}</h1>
      <p className="lede">{d.cardsLede}</p>
      <Flashcards cards={cards} lang={lang} />
    </>
  );
}
