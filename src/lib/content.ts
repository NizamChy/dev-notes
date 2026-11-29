import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import rehypeShiki from "@shikijs/rehype";

const CONTENT_DIR = path.join(process.cwd(), "content");

export interface TopicLink {
  label: string;
  url: string;
}

export interface Topic {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  links: TopicLink[];
  updated: string;
  sectionCount: number;
  quizCount: number;
  flashcardCount: number;
}

export interface SectionMeta {
  slug: string;
  number: number;
  title: string;
  summary: string;
}

export interface Section extends SectionMeta {
  html: string;
}

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain: string;
}

export interface Flashcard {
  q: string;
  a: string;
}

const readJson = <T>(file: string, fallback: T): T =>
  fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as T) : fallback;

/** "03-config-and-pool.md" -> { number: 3, slug: "config-and-pool" } */
const parseFileName = (file: string) => {
  const match = /^(\d+)-(.+)\.md$/.exec(file);
  if (!match) return null;
  return { number: Number(match[1]), slug: match[2] };
};

export function getQuiz(topic: string): QuizQuestion[] {
  return readJson(path.join(CONTENT_DIR, topic, "quiz.json"), []);
}

export function getFlashcards(topic: string): Flashcard[] {
  return readJson(path.join(CONTENT_DIR, topic, "flashcards.json"), []);
}

export function getSections(topic: string): SectionMeta[] {
  const dir = path.join(CONTENT_DIR, topic, "guide");
  if (!fs.existsSync(dir)) return [];

  return fs
    .readdirSync(dir)
    .map((file) => {
      const parsed = parseFileName(file);
      if (!parsed) return null;
      const { data } = matter(fs.readFileSync(path.join(dir, file), "utf8"));
      return {
        slug: parsed.slug,
        number: parsed.number,
        title: String(data.title ?? parsed.slug),
        summary: String(data.summary ?? ""),
      };
    })
    .filter((s): s is SectionMeta => s !== null)
    .sort((a, b) => a.number - b.number);
}

export function getTopics(): Topic[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];

  return fs
    .readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => getTopic(entry.name))
    .filter((t): t is Topic => t !== null)
    .sort((a, b) => b.updated.localeCompare(a.updated));
}

export function getTopic(slug: string): Topic | null {
  const file = path.join(CONTENT_DIR, slug, "topic.json");
  if (!fs.existsSync(file)) return null;

  const meta = readJson<Omit<Topic, "slug" | "sectionCount" | "quizCount" | "flashcardCount">>(
    file,
    { title: slug, summary: "", tags: [], links: [], updated: "" },
  );

  return {
    slug,
    title: meta.title,
    summary: meta.summary,
    tags: meta.tags ?? [],
    links: meta.links ?? [],
    updated: meta.updated ?? "",
    sectionCount: getSections(slug).length,
    quizCount: getQuiz(slug).length,
    flashcardCount: getFlashcards(slug).length,
  };
}

const markdown = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeShiki, {
    themes: { light: "github-light", dark: "github-dark-dimmed" },
    defaultColor: false,
  })
  .use(rehypeStringify);

export async function getSection(topic: string, slug: string): Promise<Section | null> {
  const dir = path.join(CONTENT_DIR, topic, "guide");
  if (!fs.existsSync(dir)) return null;

  const file = fs.readdirSync(dir).find((f) => parseFileName(f)?.slug === slug);
  if (!file) return null;

  const parsed = parseFileName(file)!;
  const { data, content } = matter(fs.readFileSync(path.join(dir, file), "utf8"));
  const html = String(await markdown.process(content));

  return {
    slug,
    number: parsed.number,
    title: String(data.title ?? slug),
    summary: String(data.summary ?? ""),
    html,
  };
}
