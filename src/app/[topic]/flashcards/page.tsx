import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getFlashcards, getTopic, getTopics } from "@/lib/content";
import { Flashcards } from "@/components/Flashcards";

type Props = { params: Promise<{ topic: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getTopics()
    .filter((t) => t.flashcardCount > 0)
    .map((t) => ({ topic: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = getTopic((await params).topic);
  return t ? { title: `Flashcards (${t.title})` } : {};
}

export default async function FlashcardsPage({ params }: Props) {
  const slug = (await params).topic;
  const topic = getTopic(slug);
  const cards = getFlashcards(slug);
  if (!topic || cards.length === 0) notFound();

  return (
    <>
      <p className="crumbs">
        <Link href={`/${slug}`}>{topic.title}</Link>
      </p>
      <h1>Viva flashcards</h1>
      <p className="lede">Answer out loud first, then flip the card to check yourself.</p>
      <Flashcards cards={cards} />
    </>
  );
}
