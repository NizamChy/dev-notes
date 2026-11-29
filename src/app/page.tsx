import Link from "next/link";
import { getSections, getTopics } from "@/lib/content";
import { TopicProgress } from "@/components/progress";

export default function Home() {
  const topics = getTopics();

  return (
    <>
      <h1>Notes from projects I built</h1>
      <p className="lede">
        Each topic walks through one real project, section by section, in Banglish. Read the guide, test yourself with
        the quiz, then drill the viva questions on flashcards. Your ticks stay in this browser.
      </p>

      {topics.length === 0 ? (
        <p>No topics yet. Add a folder under <code>content/</code> to start one.</p>
      ) : (
        <ul className="topics">
          {topics.map((t) => (
            <li key={t.slug} className="topic">
              <TopicProgress topic={t.slug} slugs={getSections(t.slug).map((s) => s.slug)} />
              <h2>
                <Link href={`/${t.slug}`}>{t.title}</Link>
              </h2>
              <p>{t.summary}</p>
              <p className="counts">
                {t.sectionCount} sections, {t.quizCount} quiz questions, {t.flashcardCount} flashcards
                {t.tags.length > 0 && <> &nbsp;/&nbsp; {t.tags.join(", ")}</>}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
