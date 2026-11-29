import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import rehypeShiki from "@shikijs/rehype";
import { DEFAULT_LANG, LANGS, type Lang } from "./i18n";

/*
  content/<topic>/topic.json          shared metadata (title, summary per language, links, tags)
  content/<topic>/<lang>/guide/NN-slug.md
  content/<topic>/<lang>/quiz.json
  content/<topic>/<lang>/flashcards.json
  If a language folder is missing, the first available language is used instead.
*/

// content/ is shipped via outputFileTracingIncludes, so dynamic reads below skip Turbopack tracing.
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
  /** language the content is actually shown in (may differ from the requested one) */
  lang: Lang;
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

type Localized = string | Partial<Record<Lang, string>>;

interface TopicFile {
  title: Localized;
  summary: Localized;
  tags?: string[];
  links?: TopicLink[];
  updated?: string;
}

const readJson = <T>(file: string, fallback: T): T =>
  fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")) as T) : fallback;

const pick = (value: Localized, lang: Lang): string =>
  typeof value === "string" ? value : (value[lang] ?? value[DEFAULT_LANG] ?? Object.values(value)[0] ?? "");

/** "03-config-and-pool.md" -> { number: 3, slug: "config-and-pool" } */
const parseFileName = (file: string) => {
  const match = /^(\d+)-(.+)\.md$/.exec(file);
  if (!match) return null;
  return { number: Number(match[1]), slug: match[2] };
};

/** The language folder to read for a topic: the requested one if it exists, else the first that does. */
export function resolveLang(topic: string, lang: Lang): Lang | null {
  const order = [lang, DEFAULT_LANG, ...LANGS];
  return order.find((l) => fs.existsSync(path.join(CONTENT_DIR, topic, l))) ?? null;
}

const langDir = (topic: string, lang: Lang) => {
  const resolved = resolveLang(topic, lang);
  return resolved ? path.join(CONTENT_DIR, topic, resolved) : null;
};

export function getQuiz(topic: string, lang: Lang): QuizQuestion[] {
  const dir = langDir(topic, lang);
  return dir ? readJson(path.join(dir, "quiz.json"), []) : [];
}

export function getFlashcards(topic: string, lang: Lang): Flashcard[] {
  const dir = langDir(topic, lang);
  return dir ? readJson(path.join(dir, "flashcards.json"), []) : [];
}

export function getSections(topic: string, lang: Lang): SectionMeta[] {
  const base = langDir(topic, lang);
  const dir = base && path.join(base, "guide");
  if (!dir || !fs.existsSync(/*turbopackIgnore: true*/ dir)) return [];

  return fs
    .readdirSync(/*turbopackIgnore: true*/ dir)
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

export function getTopicSlugs(): string[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  return fs
    .readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((e) => e.isDirectory() && fs.existsSync(path.join(CONTENT_DIR, e.name, "topic.json")))
    .map((e) => e.name);
}

export function getTopics(lang: Lang): Topic[] {
  return getTopicSlugs()
    .map((slug) => getTopic(slug, lang))
    .filter((t): t is Topic => t !== null)
    .sort((a, b) => b.updated.localeCompare(a.updated));
}

export function getTopic(slug: string, lang: Lang): Topic | null {
  const file = path.join(CONTENT_DIR, slug, "topic.json");
  const shown = resolveLang(slug, lang);
  if (!fs.existsSync(file) || !shown) return null;

  const meta = readJson<TopicFile>(file, { title: slug, summary: "" });

  return {
    slug,
    title: pick(meta.title, lang),
    summary: pick(meta.summary, lang),
    tags: meta.tags ?? [],
    links: meta.links ?? [],
    updated: meta.updated ?? "",
    lang: shown,
    sectionCount: getSections(slug, lang).length,
    quizCount: getQuiz(slug, lang).length,
    flashcardCount: getFlashcards(slug, lang).length,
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

export async function getSection(topic: string, slug: string, lang: Lang): Promise<Section | null> {
  const base = langDir(topic, lang);
  const dir = base && path.join(base, "guide");
  if (!dir || !fs.existsSync(/*turbopackIgnore: true*/ dir)) return null;

  const file = fs.readdirSync(/*turbopackIgnore: true*/ dir).find((f) => parseFileName(f)?.slug === slug);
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
