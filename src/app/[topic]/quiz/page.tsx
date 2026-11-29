import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getQuiz, getTopic, getTopics } from "@/lib/content";
import { Quiz } from "@/components/Quiz";

type Props = { params: Promise<{ topic: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return getTopics()
    .filter((t) => t.quizCount > 0)
    .map((t) => ({ topic: t.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = getTopic((await params).topic);
  return t ? { title: `Quiz (${t.title})` } : {};
}

export default async function QuizPage({ params }: Props) {
  const slug = (await params).topic;
  const topic = getTopic(slug);
  const questions = getQuiz(slug);
  if (!topic || questions.length === 0) notFound();

  return (
    <>
      <p className="crumbs">
        <Link href={`/${slug}`}>{topic.title}</Link>
      </p>
      <h1>Quiz</h1>
      <p className="lede">Each answer locks once you pick it, and the explanation shows right below.</p>
      <Quiz questions={questions} />
    </>
  );
}
